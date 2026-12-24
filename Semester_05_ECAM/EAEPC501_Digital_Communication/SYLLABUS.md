# EAEPC501: Digital Communication

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC501 |
| Other codes | EAEPC14 (2019 scheme) |
| Semester | V, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- S. Haykin, Digital Communications, Wiley
- B. Sklar, Digital Communications: Fundamentals and Applications
- J. G. Proakis, M. Salehi, Digital Communications
- [MIT OpenCourseWare 6.450, Principles of Digital Communications (R. Gallager). Free notes](https://ocw.mit.edu/courses/6-450-principles-of-digital-communications-i-fall-2006/)
- [D. MacKay, Information Theory, Inference and Learning Algorithms. Free](https://www.inference.org.uk/mackay/itila/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
