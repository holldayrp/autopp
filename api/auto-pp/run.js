const ALLOWED_ORIGIN = "chrome-extension://lndhgifadjkdgpjhdcmpbklnjafcgbda";

const TARGET_ENDPOINTS = {
  profile: (uid) => `https://www.facebook.com/profile.php?id=${encodeURIComponent(uid)}`,
  upload: "https://www.facebook.com/profile/picture/upload/",
  graphql: "https://www.facebook.com/api/graphql/"
};

const GRAPHQL_CONFIG = {
  friendlyName: "ProfileCometProfilePictureSetMutation",
  docId: "8707340955997640"
};

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");
}

function parseDataUrl(dataUrl, fallbackType = "image/jpeg") {
  const raw = String(dataUrl || "").trim();
  const commaIdx = raw.indexOf(",");

  if (commaIdx !== -1) {
    const headerPart = raw.slice(0, commaIdx);
    const base64Part = raw.slice(commaIdx + 1);
    const mimeMatch = headerPart.match(/^data:([^;]+);base64/i);
    const mimeType = mimeMatch ? mimeMatch[1] : fallbackType;
    return {
      buffer: Buffer.from(base64Part, "base64"),
      mimeType
    };
  }

  return {
    buffer: Buffer.from(raw, "base64"),
    mimeType: fallbackType
  };
}

function getWebHeadersGet() {
  return {
    "cache-control": "max-age=0",
    "upgrade-insecure-requests": "1",
    "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "accept-language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7"
  };
}

function getPhotoUploadHeaders(lsd = "") {
  return {
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.5",
    "X-FB-LSD": lsd || "gvCWfnZU1TQ4mWP_cLav_j",
    "X-ASBD-ID": "129477",
    "Origin": "https://www.facebook.com",
    "Referer": "https://www.facebook.com/",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-origin"
  };
}

function getPhotoSetHeaders(lsd = "", uid = "") {
  return {
    "accept": "*/*",
    "accept-language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
    "content-type": "application/x-www-form-urlencoded",
    "origin": "https://www.facebook.com",
    "referer": `https://www.facebook.com/profile.php?id=${uid}`,
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-origin",
    "x-asbd-id": "129477",
    "x-fb-friendly-name": GRAPHQL_CONFIG.friendlyName,
    "x-fb-lsd": lsd || "4kxxjo8hSqAFfrnnfAkqQT"
  };
}

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const { uid, xs, image } = body;

  if (!uid || !xs || !image?.dataUrl) {
    return res.status(400).json({ ok: false, message: "data tidak lengkap" });
  }

  const cleanUid = String(uid).trim();
  const cleanXs = String(xs).trim();
  const cookieHeader = `c_user=${encodeURIComponent(cleanUid)}; xs=${encodeURIComponent(cleanXs)}`;

  let html = "";
  try {
    const profileRes = await fetch(TARGET_ENDPOINTS.profile(cleanUid), {
      method: "GET",
      headers: {
        ...getWebHeadersGet(),
        Cookie: cookieHeader
      },
      redirect: "follow"
    });
    html = await profileRes.text();
  } catch (err) {
    return res.status(502).json({ ok: false, message: `gagal get profile: ${err.message}` });
  }

  if (!html) {
    return res.status(502).json({ ok: false, message: "respon kosong" });
  }

  let fb_dtsg = "NAcMC2x5X2VrJ7jhipS0eIpYv1zLRrDsb5y2wzau2bw3ipw88fbS_9A:0:0";
  let jazoest = "22366";
  let lsd = "";
  let spin_r = "1008867049";
  let spin_b = "trunk";
  let spin_t = String(Math.floor(Date.now() / 1000));

  const dtsgMatch =
    html.match(/"DTSGInitData",\[\],\{"token":"(.*?)"/) ||
    html.match(/"dtsg":\{"token":"(.*?)"/) ||
    html.match(/\["DTSGInitData",\[\],\{"token":"([^"]+)"/);
  if (dtsgMatch) fb_dtsg = dtsgMatch[1];

  const jazoestMatch = html.match(/jazoest=(\d+)/) || html.match(/"jazoest":"(\d+)"/);
  if (jazoestMatch) jazoest = jazoestMatch[1];

  const lsdMatch = html.match(/"LSD",\[\],\{"token":"(.*?)"/);
  if (lsdMatch) lsd = lsdMatch[1];

  const spinRMatch = html.match(/"__spin_r":(\d+)/);
  if (spinRMatch) spin_r = spinRMatch[1];

  const spinBMatch = html.match(/"__spin_b":"(.*?)"/);
  if (spinBMatch) spin_b = spinBMatch[1];

  const spinTMatch = html.match(/"__spin_t":(\d+)/);
  if (spinTMatch) spin_t = spinTMatch[1];

  const { buffer, mimeType } = parseDataUrl(image.dataUrl, image.type || "image/jpeg");
  const params = new URLSearchParams({
    profile_id: cleanUid,
    photo_source: "57",
    av: cleanUid,
    __aaid: "0",
    __user: cleanUid,
    __a: "1",
    __req: "z",
    __hs: "20009.HYP:comet_pkg.2.1..2.1",
    dpr: "1",
    __ccg: "GOOD",
    __rev: spin_r,
    __s: "",
    __hsi: "",
    __dyn: "",
    __comet_req: "1",
    fb_dtsg,
    jazoest,
    lsd,
    __spin_r: spin_r,
    __spin_b: spin_b,
    __spin_t: spin_t
  });

  const formData = new FormData();
  formData.append(
    "file",
    new Blob([buffer], { type: mimeType }),
    image.name || "photo.jpg"
  );

  let uploadRes = null;
  let uploadText = "";
  try {
    uploadRes = await fetch(`${TARGET_ENDPOINTS.upload}?${params.toString()}`, {
      method: "POST",
      headers: {
        ...getPhotoUploadHeaders(lsd),
        Cookie: cookieHeader
      },
      body: formData
    });
    uploadText = await uploadRes.text();
  } catch (err) {
    return res.status(502).json({ ok: false, message: `upload gagal: ${err.message}` });
  }

  const fbidMatch = uploadText.match(/"fbid":"(\d+)"/);
  if (!fbidMatch) {
    return res.status(400).json({
      ok: false,
      message: `no fbid (status ${uploadRes?.status ?? "unknown"}): ${uploadText.slice(0, 250)}`
    });
  }
  const fbid = fbidMatch[1];

  const haste_session = (html.match(/"haste_session":"(.*?)"/) || [])[1] || "";
  const hsi = (html.match(/"hsi":"(\d+)"/) || [])[1] || "";
  const comet_req = (html.match(/__comet_req=(\d+)/) || [])[1] || "1";

  const var_data = {
    input: {
      attribution_id_v2: `ProfileCometTimelineListViewRoot.react,comet.profile.timeline.list,unexpected,${Date.now()},117672,190055527696468,,`,
      caption: "",
      existing_photo_id: fbid,
      expiration_time: null,
      profile_id: cleanUid,
      profile_pic_method: "EXISTING",
      profile_pic_source: "TIMELINE",
      scaled_crop_rect: { height: 0.8079, width: 1, x: 0, y: 0.09605 },
      skip_cropping: true,
      actor_id: cleanUid,
      client_mutation_id: "3"
    },
    isPage: false,
    isProfile: true,
    sectionToken: "UNKNOWN",
    collectionToken: "UNKNOWN",
    scale: 3,
    __relay_internal__pv__ProfileGeminiIsCoinFlipEnabledrelayprovider: false
  };

  const formBody = new URLSearchParams({
    av: cleanUid,
    __aaid: "0",
    __user: cleanUid,
    __a: "1",
    __req: "1d",
    __hs: haste_session,
    dpr: "3",
    __ccg: "GOOD",
    __rev: spin_r,
    __s: "",
    __hsi: hsi,
    __dyn: "",
    __csr: "",
    __comet_req: comet_req,
    fb_dtsg,
    jazoest,
    lsd,
    __spin_r: spin_r,
    __spin_b: spin_b,
    __spin_t: spin_t,
    fb_api_caller_class: "RelayModern",
    fb_api_req_friendly_name: GRAPHQL_CONFIG.friendlyName,
    variables: JSON.stringify(var_data),
    server_timestamps: "true",
    doc_id: GRAPHQL_CONFIG.docId
  });

  let setText = "";
  try {
    const setRes = await fetch(TARGET_ENDPOINTS.graphql, {
      method: "POST",
      headers: {
        ...getPhotoSetHeaders(lsd, cleanUid),
        Cookie: cookieHeader
      },
      body: formBody.toString()
    });
    setText = await setRes.text();
  } catch (err) {
    return res.status(502).json({ ok: false, message: `set profile gagal: ${err.message}` });
  }

  if (setText.includes('"url":')) {
    return res.status(200).json({ ok: true, fbid });
  }

  return res.status(400).json({
    ok: false,
    fbid,
    message: `set profile pic failed: ${setText.slice(0, 200)}`
  });
}
