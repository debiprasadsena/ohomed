# OhoMed system architecture

[OhoMed](../README.md) · [Medicine catalogue](MEDICINE_CATALOGUE.md) · [Developer guide](DEVELOPER_GUIDE.md) · [Changelog](CHANGELOG.md)

OhoMed runs as a React web app on a phone or desktop. The browser captures input and plays audio. A Node.js API calls Sarvam and passes extracted evidence to TypeScript decision rules. The rules decide whether a pack can be identified. A user’s voice question cannot change that decision.

## From camera to result

```mermaid
flowchart TD
    A[Phone browser] --> B{Input}
    B -->|Pack| C[Check frame quality or use uploaded image]
    B -->|Prescription| D[Capture page or render PDF locally]
    B -->|Sample| E[Fictional scenario]
    C --> F[API validates consent and image]
    D --> F
    F --> G[Sarvam extraction and subject checks]
    G -->|Printed pack| H[Compare evidence with current catalogue]
    G -->|Document| I[Group readable lines and flag gaps]
    G -->|Wrong subject| J[Offer the appropriate scanner or retry]
    H -->|Unique supported match| K[Product result]
    H -->|More evidence possible| L[Request another view]
    L --> C
    H -->|Conflict or insufficient evidence| M[Explain uncertainty and offer professional help]
    E --> N[Sample decision rules]
    N --> O[Clearly labelled demo result]
```

- **Client.** [App.tsx](../apps/client/src/App.tsx) coordinates the camera, uploads and results. [Quality checks](../apps/client/src/lib/quality.ts) help select a stable frame. PDF.js renders pages locally before the app sends page images for extraction.
- **API.** The [scan handler](../apps/api/src/server.ts) validates the request and calls the [Sarvam client](../apps/api/src/sarvam/client.ts). Real images require a server-side key. Fictional samples bypass image recognition.
- **Pack decision.** [Decision rules](../packages/domain/src/decision.ts) route real packs to the [matcher](../packages/domain/src/pack.ts). It checks printed brand, form, ingredients and amounts against current catalogue entries. An optional reviewed barcode mapping can flag disagreement. It cannot identify a pack on its own.
- **Follow-up views.** A compatible second or third view can supply missing print. The API checks the previous scan ID, revision, time window and clarification state. The five-minute window applies to additional pack views.
- **Prescription decision.** The [document logic](../packages/domain/src/prescription.ts) groups selected lines for review. A summary can omit unclear text or dates. The original document remains the reference.

## Voice and touch

```mermaid
sequenceDiagram
    participant User
    participant App as Browser
    participant API as OhoMed API
    participant AI as Sarvam
    alt Spoken question
        User->>App: Ask by voice
        App->>API: Recording and scan context
        API->>AI: Saaras transcription
        AI-->>API: Transcript
        opt Topic classification needed
            API->>AI: Prism topic selection
            AI-->>API: Topic
        end
    else Topic button
        User->>App: Choose a topic
        App->>API: Topic and scan context
    end
    API-->>App: Answer text and turn ID
    App-->>User: Display answer
    opt Playback requested or voice conversation active
        App->>API: Request playback for this turn
        API->>AI: Bulbul speech when needed
        AI-->>API: Audio
        API-->>App: Audio response
        App-->>User: Play answer
    end
```

The API selects supported answers using the current scan. Sarvam Chat assists with extraction and bounded responses. Translation combines bundled interface strings and Sarvam Translate. The diagram shows the typical path. Some prompts are bundled, some responses are cached, and unsupported questions can end in clarification.

[Voice controls](../apps/client/src/components/useMedicineAudio.ts) manage interruptions, cancellation and follow-ups. A tapped prescription topic waits for the user to request playback. Asking by voice can trigger a spoken reply. The [result screen](../apps/client/src/components/MedicineResult.tsx) distinguishes retrying a failed topic from replaying an answer whose audio failed.

## Data handling and deployment

| Boundary | What to expect |
| --- | --- |
| Browser | The selected language persists locally. Optional unlisted-name reports stay in the tab until exported. The [service worker](../apps/client/public/sw.js) excludes API traffic from its shell cache. |
| API and provider | Live images, spoken questions and relevant text can be processed by Sarvam. Keep the provider key server-side. Use fictional samples for public demonstrations. |
| Session state | The [store](../apps/api/src/store.ts) keeps scans and voice turns in process memory. Signed session tokens carry scan data and can restore a scan across instances. Treat them as sensitive and exclude them from logs and screenshots. |
| Serverless limits | Voice turns are process-local. A different instance or a restart can interrupt replay. The follow-up time limit does not guarantee deletion of all data after five minutes. |
| Hosting | [Vercel configuration](../vercel.json) serves the Vite build and routes API requests to the bundled Node handler. Local Vite development proxies requests to port 4000. |

See the [developer guide](DEVELOPER_GUIDE.md#4-important-api-routes) for routes and [validation steps](DEVELOPER_GUIDE.md#7-validate-changes) for the checks to run before deployment.
