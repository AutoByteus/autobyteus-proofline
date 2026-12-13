# Listing PR draft — Proofline 0.3.0

**Title:** Offer Proofline 0.3.0 to nodes running frontend contract 7

**Body:** Rebuild Proofline on the application SDK 0.4.1 line for AutoByteus 1.5.16-beta.9 and newer nodes running contract 7. The manifest and backend contracts stay at 5 and 7 respectively. No changes to the application's features, samples, claims, or configuration fields. Keep the existing listing ID so an owner can update an older listing installation in place.

## Changes to applications-listing.json

Base inspected: [AutoByteus/autobyteus-applications fbade8c72e](https://github.com/AutoByteus/autobyteus-applications/blob/fbade8c72e19a6d70cbb5780c46fff6ee8355430/applications-listing.json). On the existing entry with ID `autobyteus/proofline`, keep all other fields and update:

| Field | Released value |
| --- | --- |
| version | `0.3.0` |
| requires.frontendSdkContractVersion | `7` (string) |
| packageUrl | `https://github.com/AutoByteus/autobyteus-proofline/releases/download/v0.3.0/proofline-0.3.0.tar.gz` |
| sha256 | Take the 64 lowercase hex characters from the **published Linux workflow** file `proofline-0.3.0.tar.gz.sha256`, after verifying that file against the published package. Do not copy the local candidate's checksum. |

Delivery: only after the new desktop beta and Proofline v0.3.0 are released, verify both assets and fill the digest, check the listing, then open the PR. After merge and maintainer signing, verify the live signature and both update offers on a clean, isolated beta node. The publication and signature are not implementation checks.
