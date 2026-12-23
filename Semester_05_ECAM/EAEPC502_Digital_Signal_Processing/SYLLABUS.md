# Detailed Syllabus & Exam Guide: Digital Signal Processing

- **Course Codes**: `EAEPC502` (NEP Scheme) / `EAEPC15` (2019 Scheme: *DSP Algorithms & Architecture*)
- **Semester**: V (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-0T-2P` | **4 Credits**
- **Pre-Requisites**: Signals & Systems (`EAEPC302`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from NSUT East Campus Mid-Sem Sept 2025 & End-Sem Nov–Dec 2025 `EAEPC502` & `EAEPC15` CO-tagged exams + official curriculum outlines)*

### Unit I (`CO1`): Discrete-Time Transforms, DFT & FFT Algorithms
- Difference between **DTFT** and **DFT** (governing equations, frequency sampling, spectral leakage).
- Z-transform & ROC computations of finite/infinite sequences (e.g. $x[n] = u[n] - u[n-7]$).
- Circular convolution using matrix method and DFT/IDFT; linear convolution via overlap-add / overlap-save.
- **Fast Fourier Transform (FFT)**: Radix-2 Decimation-in-Time (**DIT-FFT**) and Decimation-in-Frequency (**DIF-FFT**) butterfly structures & computational complexity.

### Unit II (`CO2`): Finite Impulse Response (FIR) Digital Filters & Realizations
- Distinction between **FIR** and **IIR** filters (phase linearity, stability, feedback, order).
- **Linear-Phase FIR Filters**: Conditions on impulse response symmetry (Types I–IV) & realizations (Direct Form, Cascade, Linear-Phase symmetric structures).
- **FIR Filter Design**: **Windowing Techniques** (Rectangular, Bartlett, Hanning, Hamming, Blackman windows) and Frequency Sampling method.

### Unit III (`CO3`): Infinite Impulse Response (IIR) Digital Filter Design
- Analog-to-digital filter mappings: **Impulse Invariant Transformation** and **Bilinear Transformation** (frequency pre-warping).
- Analog prototype filters: **Butterworth** and **Chebyshev** filter order & pole computation from stopband/passband attenuation specs ($\alpha_p, \alpha_s$).
- IIR realization structures (Direct Form I/II, Cascade, Parallel).

### Unit IV (`CO4`): Programmable DSP Processor Architecture (`EAEPC15` / DSP Architecture)
- Architectural features required for real-time DSP vs. general-purpose CPUs: Hardware MAC (Multiply-Accumulate), Harvard/Modified Harvard architecture, circular addressing, bit-reversed addressing, zero-overhead looping.
- **Texas Instruments TMS320C5x / TMS320C6x Processor**: Functional block diagram, buses, auxiliary registers, pipelines, and Fixed-point vs. Floating-point arithmetic issues (overflow, quantization, limit cycles).

### Unit V (`CO5`): Multirate Digital Signal Processing & Applications
- Sampling rate alteration: **Decimation** (downsampling by factor $M$) and **Interpolation** (upsampling by factor $L$ — $Z$-transform derivation $Y(z)=X(z^L)$).
- Noble identities, polyphase filter structures, fractional sampling rate conversion ($L/M$).
- **Quadrature Mirror Filters (QMF)**, **Subband Coding**, and DSP applications in audio/speech/biomedical/ML feature pipelines.

### Laboratory Component (`2P`)
- MATLAB / Python implementations of DFT/FFT, circular convolution, window-based FIR filters, Butterworth/Chebyshev IIR design via Bilinear transformation, and multirate decimation/interpolation.

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally in [`Extracted_Contents/Gate/02_Standard_Textbooks_by_Subject/06_Signals_and_Systems/`](../../../Gate/02_Standard_Textbooks_by_Subject/06_Signals_and_Systems/)**:
  - `Corinthios - Signals, Systems, Transforms, and Digital Signal Processing with MATLAB.pdf`
  - `Fourier Transforms Reference Guide.pdf`
- **Additional Standard Texts**: John G. Proakis & Dimitris G. Manolakis, *Digital Signal Processing: Principles, Algorithms, and Applications*; Sanjit K. Mitra, *Digital Signal Processing*; B. Venkataramani & M. Bhaskar, *Digital Signal Processors: Architecture, Programming and Applications* (for `CO4` TMS architecture).

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2025.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202025.pdf) (`p-30` `EAEPC502`, `p-49` `EAEPC15`)
  - [`B.TECH - END SEMESTER - 2025.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202025.pdf) (`p-35` `EAEPC502`, `p-58` `EAEPC15`)
- **Google Drive Direct Links**:
  - [Sept 2024 Mid-Sem (`EAEPC15`)](https://drive.google.com/file/d/1KnuoaH-LAwdDkdQ574EmrOt6d9xxnCdT/view) | [Nov–Dec 2024 End-Sem (`EAEPC15`)](https://drive.google.com/file/d/1iBJ_d0tNqsillSwqmVweAIQD9ObiUPGi/view)
  - [2023 Mid-Sem (`EAEPC15`)](https://drive.google.com/file/d/11drnZ5qAlink_aenYJk7smwPkU363snr/view) | [2023 End-Sem (`EAEPC15`)](https://drive.google.com/file/d/1RwQperbuKxgvxtgztRgsrKfguR662kNG/view)
