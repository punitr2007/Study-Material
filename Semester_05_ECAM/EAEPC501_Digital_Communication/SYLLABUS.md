# Detailed Syllabus & Exam Guide: Digital Communication

- **Course Codes**: `EAEPC501` (NEP Scheme) / `EAEPC14` (2019 Scheme) *(Cross-listed ECE code: `ECECC502`/`ECECC14`)*
- **Semester**: V (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-0T-2P` | **4 Credits**
- **Pre-Requisites**: Signals & Systems (`EAEPC302`), PTRP (`EAEPC303`), Communication Engineering (`EAEPC405`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from NSUT East Campus Mid-Sem Sept 2025 & End-Sem Sept/Nov–Dec 2025 `EAEPC501` / `EAEPC14` CO-tagged exams + official curriculum summary)*

### Unit I (`CO1`): Digital Communication Model & Information Theory
- Block diagram, advantages, limitations & performance limits of digital communication systems.
- **Information Theory Measures**: Self-information, Discrete Memoryless Source (DMS), **Entropy** $H(X)$ numericals, Mutual Information, Discrete Memoryless Channels (DMC), Binary Symmetric Channel (BSC).
- **Shannon–Hartley Channel Capacity Theorem** & limits.
- **Source Coding**: Shannon–Fano coding and Huffman coding construction.

### Unit II (`CO2`): Sampling, Waveform Coding & Baseband Line Formats
- Ideal, natural, and **Flat-Top Sampling** (circuit & spectrum analysis).
- **Pulse Code Modulation (PCM)**: Sampling, uniform/non-uniform **Quantization** (quantization error & SQNR), Encoding, and Bit-rate numericals.
- **DPCM, Delta Modulation (DM)** (block diagram of modulator/demodulator, **granular noise** vs. **slope overload distortion**), Adaptive Delta Modulation (ADM), Linear Predictive Coding.
- **Baseband Line Coding**: Unipolar NRZ/RZ, Polar NRZ/RZ, Bipolar AMI, **Manchester encoding** waveform drawing & PSD.

### Unit III (`CO3`): Baseband Shaping, ISI & Optimum Reception
- **Intersymbol Interference (ISI)** and **Nyquist Criterion for Distortionless Transmission** (raised-cosine pulse shaping, correlative coding/duobinary).
- **Eye Pattern**: Interpreting timing jitter, noise margin, ISI, and sensitivity from eye diagrams.
- **Optimum Receivers**: **Matched Filter**, Correlator receiver, and Adaptive Equalization.

### Unit IV (`CO4`): Digital Passband Modulation Schemes
- Geometric / signal-space representation of signals (Gram-Schmidt orthogonalization).
- Generation, coherent/non-coherent detection, Power Spectral Density (PSD), and Bit Error Rate (BER) performance of:
  - **ASK (OOK)**, **BFSK**, **BPSK**, **QPSK**, **M-ary QAM**.
  - **Differential Phase Shift Keying (DPSK)**: Differential encoding principle & non-coherent detection advantages over coherent PSK.
- Carrier & symbol synchronization basics.

### Unit V (`CO5`): Error Control Coding
- Channel coding theorem & error detection/correction concepts.
- **Linear Block Codes** (generator matrix $\mathbf{G}$, parity-check matrix $\mathbf{H}$, syndrome decoding, **Hamming Codes**).
- **Cyclic Codes** (polynomial representation, systematic encoder/syndrome calculator).
- **Convolutional Codes** (state diagram, trellis diagram) and **Viterbi Decoding**.

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally in [`Extracted_Contents/Gate/02_Standard_Textbooks_by_Subject/08_Communications/`](../../../Gate/02_Standard_Textbooks_by_Subject/08_Communications/)**:
  - Sanjay Sharma, *Communication Systems (Analog & Digital)*
  - `Detection and Coding in Communication Systems.pdf`
  - GATE Communications Comprehensive Notes (`Part 1`, `Part 2`, `Part 3`) & `EC Communication System Guide.pdf`
- **Additional Standard Texts**: Simon Haykin, *Digital Communications* (Wiley); Bernard Sklar, *Digital Communications: Fundamentals and Applications* (Pearson); John G. Proakis & Masoud Salehi, *Digital Communication*.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2025.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202025.pdf) (`p-31` `EAEPC501`, `p-52` `EAEPC14`)
  - [`B.TECH - END SEMESTER - 2025.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202025.pdf) (`p-31`–`p-32` `EAEPC501`, `p-60` `EAEPC14`)
- **Google Drive Direct Links**:
  - [Sept 2024 Mid-Sem (`EAEPC14`)](https://drive.google.com/file/d/17WdGwOBJFxuyfCNhXpSs041bg1RbzEKN/view) | [Nov–Dec 2024 End-Sem (`EAEPC14`)](https://drive.google.com/file/d/1S5ZA7TPmlk8S2dy9vk2Dj6285V3vL8w0/view)
  - [2023 Mid-Sem (`EAEPC14`)](https://drive.google.com/file/d/1NjH0mR_jdzTJ3HSqzG9fkHXl317SIcLt/view) | [2023 End-Sem (`EAEPC14`)](https://drive.google.com/file/d/1fm981EmvrPn0hX7hOTk-bzJZvF-M4Y0l/view)
