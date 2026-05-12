/**
 * AWS Signature Version 4 — pure browser implementation
 * Uses Web Crypto API (SubtleCrypto) — no Node.js, no Buffer, no SDK
 */

const enc = new TextEncoder();

function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(key, data) {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    typeof key === "string" ? enc.encode(key) : key,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return crypto.subtle.sign("HMAC", cryptoKey, enc.encode(data));
}

async function sha256(data) {
  return crypto.subtle.digest("SHA-256", enc.encode(data));
}

function getDateStamp(date) {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

function getAmzDate(date) {
  return date.toISOString().replace(/[:-]/g, "").slice(0, 15) + "Z";
}

/**
 * Sign and execute an SQS request.
 * @param {object} opts
 * @param {string} opts.region
 * @param {string} opts.accessKeyId
 * @param {string} opts.secretAccessKey
 * @param {string} [opts.sessionToken]
 * @param {string} opts.action  - e.g. "ListQueues"
 * @param {Record<string,string>} [opts.params] - additional query/body params
 * @param {string} [opts.queueUrl] - if set, use this as the endpoint path
 */
export async function sqsRequest({ region, accessKeyId, secretAccessKey, sessionToken, action, params = {}, queueUrl }) {
  const service = "sqs";
  const host = `sqs.${region}.amazonaws.com`;
  const endpoint = queueUrl ? new URL(queueUrl) : new URL(`https://${host}/`);
  const url = `https://${host}${endpoint.pathname}`;

  const date = new Date();
  const dateStamp = getDateStamp(date);
  const amzDate = getAmzDate(date);

  // Build form-encoded body
  const bodyParams = new URLSearchParams({
    Action: action,
    Version: "2012-11-05",
    ...params,
  });
  const body = bodyParams.toString();
  const bodyHash = toHex(await sha256(body));

  // Headers
  const headers = {
    "content-type": "application/x-www-form-urlencoded",
    host,
    "x-amz-date": amzDate,
    ...(sessionToken ? { "x-amz-security-token": sessionToken } : {}),
  };

  const signedHeaderKeys = Object.keys(headers).sort();
  const canonicalHeaders = signedHeaderKeys.map((k) => `${k}:${headers[k]}`).join("\n") + "\n";
  const signedHeaders = signedHeaderKeys.join(";");

  const canonicalRequest = [
    "POST",
    endpoint.pathname || "/",
    "",
    canonicalHeaders,
    signedHeaders,
    bodyHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    toHex(await sha256(canonicalRequest)),
  ].join("\n");

  // Derive signing key
  const kDate = await hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = await hmac(kDate, region);
  const kService = await hmac(kRegion, service);
  const kSigning = await hmac(kService, "aws4_request");
  const signature = toHex(await hmac(kSigning, stringToSign));

  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      ...headers,
      Authorization: authorization,
    },
    body,
  });

  const text = await res.text();
  if (!res.ok) {
    // Parse error from XML
    const msg = text.match(/<Message>(.*?)<\/Message>/)?.[1] || text.match(/<message>(.*?)<\/message>/)?.[1] || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return text;
}

/** Parse a simple XML response into an object */
export function parseXml(xml) {
  const parser = new DOMParser();
  return parser.parseFromString(xml, "text/xml");
}

/** Extract all text values of a tag from parsed XML */
export function xmlAll(doc, tag) {
  return Array.from(doc.getElementsByTagName(tag)).map((el) => el.textContent);
}

export function xmlOne(doc, tag) {
  return doc.getElementsByTagName(tag)[0]?.textContent ?? null;
}
