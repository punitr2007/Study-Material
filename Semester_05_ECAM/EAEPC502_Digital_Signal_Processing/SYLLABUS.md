# EAEPC502: Digital Signal Processing

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC502 |
| Other codes | EAEPC15 DSP Algorithms and Architecture (2019 scheme) |
| Semester | V, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- J. G. Proakis, D. G. Manolakis, Digital Signal Processing
- S. K. Mitra, Digital Signal Processing
- B. Venkataramani, M. Bhaskar, Digital Signal Processors
- [S. W. Smith, The Scientist and Engineer's Guide to DSP. Free](https://www.dspguide.com/)
- [A. Downey, Think DSP. Free](https://greenteapress.com/wp/think-dsp/)
- [P. Prandoni, M. Vetterli, Signal Processing for Communications. Free](https://www.sp4comm.org/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
