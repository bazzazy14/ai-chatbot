# AI Chatbot – Batch Image Query (Frontend)

## Overview
This project is a frontend prototype for a batch image analysis chatbot. It allows users to upload multiple images, ask a single question, and receive individual responses for each image. The main focus of this project is designing a clear, user friendly interaction flow while keeping the architecture simple and scalable for future AI integration.

The project is intentionally built without a backend to emphasize UX decisions, state management, and concurrency handling on the frontend.

---

## Design Approach
The interface uses a warm, neutral color palette to create a calm and approachable experience. This choice was intentional, as tools involving AI and user generated content benefit from feeling trustworthy rather than overwhelming.

Inter was chosen as the primary typeface for its readability and accessibility in modern interfaces. A simple logo was added to give the project a product ready feel and to treat it as an early beta rather than a purely functional demo.

---

## User Experience
The UI is organized into three clear sections: image upload, question input, and results. This structure helps first time users immediately understand how to use the tool without instructions.

Small UX details were added throughout to guide users naturally:
- Tooltips appear on hover to explain required actions
- The “Ask All” button remains disabled until all conditions are met
- The button label updates dynamically to reflect how many images will be processed

Users can upload images by clicking the file picker or by dragging and dropping files into the interface. Visual feedback confirms successful drag actions, and file validation ensures only supported image types are accepted.

---

## Frontend Logic
The project is built using HTML, CSS, and JavaScript to keep the stack lightweight and transparent.

Uploaded images are stored as objects with unique identifiers and rendered as individual chat style cards. Each card maintains its own state and message history, making the UI easy to reason about and extend.

Destructive actions such as removing images or resetting the session require confirmation to prevent accidental data loss. A small logging utility records user actions with timestamps to assist with debugging during development.

---

## Simulated AI Processing
To model real world AI behavior without a backend, the project uses `Promise.all()` to simulate parallel processing. Each image is handled independently with randomized response times to mimic asynchronous API calls.

This structure was designed to scale directly into a real AI integration. Replacing the mock logic with a vision or multimodal API would not require changes to the overall UI or state management.

---

## Future Improvements
Planned enhancements include:
- Integrating a real AI vision or multimodal API
- Adding per image retry and cancel controls
- Supporting additional image formats such as RAW or DNG
- Refactoring the UI into a component based architecture for larger scale use

---

## Development Notes
ChatGPT was used as a support tool during development for UX brainstorming, variable naming, and debugging assistance. All design decisions, structure, and logic were implemented intentionally with a focus on clarity, usability, and maintainability.

