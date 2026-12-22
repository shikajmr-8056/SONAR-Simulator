# SONAR · Acoustic Intelligence Simulator

An educational 3D acoustic simulation with a square scene and a live control room. It runs in a browser without hardware, microphone access, API keys, or a network connection.

## Run immediately

1. Extract the ZIP. In the extracted folder, open **dist/index.html** in Chrome, Edge or Firefox. All runtime assets are bundled in that file.
2. Choose **Run demo** and start an ambulance, fire engine, fan or pump sequence. Start at a low volume. The first automatic demo enables browser audio unless you have already chosen a sound setting.
3. For manual use, turn on **Sound** in the header. Muting playback keeps the simulated sensor active.

The first load can take a few seconds. WebGL 2 provides the fastest rendering. A CPU rasterizer renders the same Three.js meshes in browsers without WebGL. Use **Settings → Graphics → Low** on slower machines.

## Try the two scenarios

**Traffic**

- Choose **Ambulance** or **Fire engine**. Click a highlighted incoming lane, a direction pin or one of the four approach buttons. A blocked placement moves back to a free space on that lane. Use the focus button to track the vehicle.
- Watch the siren score, bearing and signal monitor. After confirmation, existing traffic clears through yellow and all-red before the selected approach gets priority green. Vehicles ahead keep moving in order. The normal cycle resumes after the emergency vehicle exits the conflict area.
- The intersection uses straight-through, left-hand traffic with two incoming and two outgoing lanes per approach. Traffic queues are simplified. The outer lane can be crowded. Try the inner lane or a direction button for a clear first demonstration.

**Industrial**

- Click any of the eight machines or choose its card. Select a fault type and severity, then choose **Inject fault**. Watch for vibration, changed sound, the red alert and the estimated direction.
- Choose **Move sensor** and click clear floor space. The detector starts a new measurement. Compare the bearings from the two locations.
- Acknowledge the alert, isolate the machine or choose **Repair**. Repair removes the abnormal sound and returns the machine to service. One fault can be active at a time.

## Controls

| Control | Action |
| --- | --- |
| Traffic / Industrial | Change environment and start a fresh scene |
| Drag or scroll | Orbit or zoom |
| Shift-drag or right-drag | Pan |
| Layers / frame icons | Switch to top view or restore the default camera |
| Pause or space bar | Freeze time and fade out audio |
| Speed | Cycle through 1×, 2× and 0.5× |
| Restart | Clear events and reset the scene |
| Acoustic vision | Emphasize wave propagation and sensor coverage |
| Acoustic monitor | Open microphone levels, arrival delays and spike activity |
| Event log | Inspect the sequence of events and timestamps |
| Settings | Adjust volume, listening position, sensor noise, threshold, traffic density, graphics and labels |
| Escape | Dismiss the dialog or cancel manual placement |

The compass uses a north-up reference even when the camera rotates. A road name is the vehicle's incoming approach. A bearing is the instantaneous angle from the off-centre sensor to the source. Those two values can differ.

## Develop with Node.js

Use Node.js 22.12 or newer with npm. The first dependency installation requires internet access. In the extracted project folder run the following commands.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. To check, test and rebuild the offline file, run the following commands.

```sh
npm run check
npm test
npm run build
npm run preview
```

Node.js runs Vite and the tests. The app itself runs entirely in the browser. No backend is needed.

## What the simulation measures

This project does **not** load trained weights from an SNN or use live microphones. It generates synthetic audio and sensor features from the same scenario parameters. Speaker playback is separate from the virtual sensor. The detector does not analyze the speaker output. Its scores are simulated activity measures, not accuracy claims.

- A fixed 60 Hz simulation clock drives movement. Every 50 ms, the detector compares a synthetic 32-band spectrum against a reference, updates twelve leaky integrate-and-fire neurons and combines excess energy with their recent firing rate. A confirmation window filters brief changes. Threshold and noise affect the result.
- Four virtual microphones form an 8.5 × 9.5 cm rectangle. The model computes distances from the source to each microphone, arrival delays at 343 m/s and fractional sample offsets at 32 kHz. Opposing microphone pairs estimate the horizontal bearing. North is 0°, east is 90° and angles increase clockwise.
- Range is a separate synthetic observation used with the known road or machine map. It cannot be inferred from one bearing alone. When candidates overlap, move the sensor and compare the new reading. The model omits room reflections, occlusion, multiple concurrent emergencies and complex multi-source separation.
- The vehicle type and mechanical fault name are selected scenario inputs. The detector reports a siren or an acoustic anomaly. The simulation is for demonstrations only and cannot operate real traffic signals or diagnose real equipment.

## Source guide

| File | Responsibility |
| --- | --- |
| src/main.tsx, src/style.css | React controls, responsive layout, simulation clock |
| src/Telemetry.tsx, src/Vehicles.tsx | Radar, activity displays and dispatch illustrations |
| src/simulation.ts | Vehicles, signal controller, fault lifecycle, demonstrations |
| src/acoustics.ts | Synthetic observations, spike logic and bearing estimates |
| src/audio.ts | Web Audio synthesis, attenuation and stereo positioning |
| src/renderer.ts, src/software.ts | Camera, picking, overlays, WebGL and CPU rendering |
| src/city.ts, src/factory.ts, src/ground.ts, src/shapes.ts | Procedural Three.js models and surfaces |
| tests/lab.test.ts | Automated tests for both scenarios |

To integrate a real model later, replace the simulated detector in src/acoustics.ts with an adapter for the trained model's actual sample rate, feature preprocessing, spike encoding and output labels. Keep the sensor estimate separate from scenario selection and verify the model independently.

Third-party licenses are included in THIRD-PARTY-NOTICES.txt.
