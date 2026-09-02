# Sign work-order photo uploads from the command line

```bash
export INFRAI_API_KEY=your_key
npm install
npm run setup
npm run dev
```

The setup command creates `field-service-assets`; provisioning the bucket is an explicit part of the runbook. Infrai then issues a short-lived presigned PUT URL, so photo bytes travel from the technician's browser to storage rather than through this Node service. One key, one bill covers this storage call and the rest of the Infrai interface.

## Request the upload slot

Send the work-order state, the technician's follow-up category, and the file boundary:

```bash
curl --request POST http://localhost:3000/work-orders/photo-upload \
  --header 'content-type: application/json' \
  --data '{
    "workOrderId": "wo_4821",
    "dispatchStatus": "on_site",
    "followUp": "repair",
    "fileName": "panel-before.jpg",
    "contentType": "image/jpeg",
    "sizeBytes": 2400000
  }'
```

Expected response:

```json
{
  "uploadUrl": "https://signed-upload-host/path",
  "method": "PUT",
  "objectKey": "work-orders/wo_4821/on_site/repair/panel-before.jpg",
  "nextStatus": "photo_pending_upload"
}
```

The browser uses `uploadUrl` with `method: "PUT"` and sends the file as the request body. The service never accepts file bytes.

## The dispatch rule

`scheduled` work orders cannot receive field photos. Once the technician is `en_route`, `on_site`, or `completed`, the policy builds a key containing the work order, dispatch state, follow-up category, and sanitized file name. The signer also binds the declared content type and byte ceiling.

The one real gotcha is path placement: bucket and object key belong in `/v1/storage/object/presign/{bucket}/{key}`; signing options belong in the JSON body. The client decodes Infrai's envelope before interpreting status, surfaces business rejections to the caller, and backs off on rate limits. Each signing request carries a stable idempotency key.

## Verify the decision

```bash
npm test
npm run typecheck
```

The focused test submits an `on_site` repair photo and expects `work-orders/wo_4821/on_site/repair/panel-before.jpg`. It also checks that a `scheduled` dispatch is rejected before any storage request is made.

## Boundary

This repository owns upload authorization and object naming. Persisting the returned object key on a work order and confirming the browser PUT belong to the surrounding field-service application.

## Before this ships: Field Service Presigned Uploads

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Field Service Presigned Uploads.

**Account & key**

**Field Service Presigned Uploads:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Field Service Presigned Uploads: Storage**
- **Field Service Presigned Uploads:** Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- **Field Service Presigned Uploads:** Presigned URLs expire — set the shortest workable lifetime. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are reclaimed.
