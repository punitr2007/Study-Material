# Discipline Elective: Information Theory and Secrecy Analysis with ML

- **Course Codes**: `EAEPE502` (NEP Scheme) / `EAEPE02` (2019 Scheme)
- **Typical Semester**: V (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-1T-0P` / `4` Credits *(verify tutorial/practical split via UMS)*
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `25` Old Theory)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from NSUT East Campus Mid-Sem Sept 2025 `EAEPE502` & `EAEPE02` exams + NSUT syllabus outline)*

### Unit I (`CO1`): Entropy & Information Measures (Discrete & Continuous)
- Self-information, discrete entropy $H(X)$, infinite discrete probability distributions.
- **Differential Entropy** $h(X)$ for continuous random variables (Uniform, Gaussian derivations), relative entropy (KL Divergence) & Mutual Information $I(X;Y)$.

### Unit II (`CO2`): Source Coding & Data Compression
- Asymptotic Equipartition Property (AEP), uniquely decodable & instantaneous prefix codes.
- **Kraft–McMillan Inequality** numerical verification on candidate code sets.
- Huffman Coding & **Lempel–Ziv (LZ77/LZ78)** universal dictionary coding on bit streams.

### Unit III (`CO3`): Discrete Channels & Shannon Capacity
- **Discrete Memoryless Channels (DMC)**: Channel transition matrix $P(Y|X)$, Mutual Information, Capacity $C$.
- **Binary Symmetric Channel (BSC)** and **Binary Erasure Channel (BEC)** capacity derivations & numericals.
- **Band-Limited AWGN Channel**: Derivation of Shannon–Hartley capacity $C = B\log_2(1 + \text{SNR})$ and SNR/bandwidth tradeoff numericals (e.g., 3000 Hz, 20 dB $\rightarrow$ 25 dB).

### Unit IV & Unit V (`CO4 / CO5`): Physical Layer Secrecy & Machine Learning Integration
*(Second half / post-Mid-Sem syllabus outlined from NSUT curriculum summaries)*:
- **Wiretap Channel Model** (Wyner), **Secrecy Capacity** $C_s = (C_m - C_w)^+$, Artificial Noise & Physical Layer Security metrics (secrecy outage probability, intercept probability).
- **Machine Learning for Secrecy Analysis**: Anomaly/eavesdropper detection, intelligent beamforming/relay selection, privacy & leakage prediction in wireless channels.

---

## Standard Textbooks
1. Thomas M. Cover & Joy A. Thomas, *Elements of Information Theory*, Wiley.
2. Claude E. Shannon / Ranjan Bose, *Information Theory, Coding and Cryptography*, McGraw-Hill.
3. Matthieu Bloch & João Barros, *Physical-Layer Security: From Information Theory to Security Engineering*, Cambridge University Press.

---

## Verified Past Year Question Papers
- **Local Merged Bundle**:
  - [`B.TECH - MID SEMESTER - 2025.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202025.pdf) (`p-35` `EAEPE502`, `p-60` `EAEPE02`)
- **Google Drive (`EAEPE02`)**:
  - [Sept 2024 Mid](https://drive.google.com/file/d/1nbKSVq0pDNayThyO0PGzLT5x1hbG2PjK/view) | [Nov–Dec 2024 End](https://drive.google.com/file/d/1kh16aLrSf6IbJwwFS-H9zTMlZroRdLom/view) | [2023 End](https://drive.google.com/file/d/1r9lt22ngkqf_QFK22yGSQUDnLTXtqUEf/view)
