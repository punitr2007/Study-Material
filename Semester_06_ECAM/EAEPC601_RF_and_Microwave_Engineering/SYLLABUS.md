# Detailed Syllabus & Exam Guide: RF and Microwave Engineering

- **Course Codes**: `EAEPC601` (NEP Scheme) / `EAEPC20` (2019 Scheme)
- **Semester**: VI (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-0T-2P` (standard core structure) | **4 Credits**
- **Pre-Requisites**: Electromagnetic Waves & Radiating Systems (`EAEPC403` / `EAEPC13`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from NSUT East Campus Mid-Sem 2025/2026 & End-Sem 2024/2026 `EAEPC601` & `EAEPC20` CO-tagged exams)*

### Unit I (`CO1`): Microwave Spectrum, Vacuum Tubes & Solid-State Sources
- Microwave frequency bands, waveguides/resonators, applications of microwave engineering.
- **Microwave Vacuum Tubes**:
  - **Two-Cavity & Reflex Klystron**: Velocity modulation, bunching process, Applegate diagram, mode characteristics, beam power, efficiency numericals ($J_1(X')$).
  - **Traveling Wave Tube (TWT)** vs. Cavity Resonators.
  - **Magnetron**: Multi-cavity cylindrical magnetron construction, $\pi$-mode oscillation formation, Hull cutoff conditions.
- **Solid-State Microwave Devices**: **Gunn Diode** (transferred-electron / RWH theory, negative differential resistance domains) and **IMPATT Diode** (avalanche & transit-time phase delay).

### Unit II (`CO2`): Microwave Network Analysis & Multiport Passive Devices
- Power vs. voltage ratios; **dB, dBm, dBW** conversions.
- **Scattering Matrix ($[S]$ Matrix)**: Wave formulation for $N$-port microwave networks, converting $[Z] \leftrightarrow [S]$, properties of **reciprocal**, **lossless** (unitary), and matched networks.
- **Microwave Passive Components**:
  - **H-plane Tee, E-plane Tee & Magic Tee** (derivation of 4-port $[S]$ matrix).
  - **Directional Coupler**: Coupling ($C$), Directivity ($D$), Isolation ($I$), Insertion Loss definitions & $[S]$ matrix.
  - Non-reciprocal ferrite devices: **Isolator** and **Circulator** (Faraday rotation / Y-junction operation).

### Unit III (`CO3`): Impedance Matching & Transmission Line Circuits
- Importance of RF impedance matching & network selection criteria.
- **Smith Chart** applications in solving matching problems & normalized admittance/impedance conversions.
- **Single-Stub & Double-Stub Tuning** methods.
- **Quarter-Wave & Multi-Section Transformers**: Single-section $\lambda/4$ matching ($Z_T = \sqrt{Z_0 R_L}$, reflection coefficient vs. $f/f_0$), **Binomial** multi-section maximally flat & Chebyshev matching transformers, distributed line numericals ($L, C \rightarrow Z_0$).

### Unit IV (`CO4`): Microwave Filter Design
- Filter design via **Image Parameter Method** (image impedance $Z_i$ and propagation factor $\gamma$ derivations for T/Pi sections).
- **Insertion Loss Method** for maximally flat & equal-ripple low-pass prototypes.
- Lumped-to-distributed transformation at microwave frequencies: **Richards' Transformation** and **Kuroda's Identities**.

### Unit V (`CO5`): Microwave Measurements, Radar & EM Simulation
- **Microwave Bench Measurements**: Frequency (slotted-line, double-minima, wavemeter), **VSWR**, Impedance, Attenuation, and Power measurements.
- Directional coupler parameter measurement setups.
- Microwave Radar measurements & RF CAD simulation overview (e.g., planar circuit/antenna simulation in HFSS/CST).

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally (`Electromagnetics Foundation`)**: [`Extracted_Contents/Gate/02_Standard_Textbooks_by_Subject/09_Electromagnetics/Sadiku - Elements of Electromagnetics.pdf`](../../../Gate/02_Standard_Textbooks_by_Subject/09_Electromagnetics/Sadiku%20-%20Elements%20of%20Electromagnetics.pdf)
- **Standard Course Textbooks**:
  1. **David M. Pozar**, *Microwave Engineering*, Wiley *(primary text for $S$-parameters, Smith chart, matching transformers, image/insertion loss filters, Richards/Kuroda!)*.
  2. **Samuel Y. Liao**, *Microwave Devices and Circuits*, Prentice Hall *(primary text for Klystron, Magnetron, TWT, Gunn, IMPATT!)*.
  3. **Robert E. Collin**, *Foundations for Microwave Engineering*, Wiley-IEEE Press.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202026.pdf) (`p-33` `EAEPC601`, `p-36` `EAEPC20`)
  - [`B.TECH - END SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202026.pdf) (`p-15`–`p-16` `EAEPC601`, `p-12`–`p-13` `EAEPC20`)
  - [`MID-Sem. (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/MID-Sem.%20%282025%29.pdf) (`p-39` `EAEPC20`)
- **Google Drive Direct Links**:
  - [Feb 2026 Mid-Sem (`EAEPC601`)](https://drive.google.com/file/d/1ZboxQ2fKxqttYFJ1TViLHVTJxkShvkBu/view) | [Feb 2026 Backlog (`EAEPC20`)](https://drive.google.com/file/d/1WAAOvPDX5x8K_ixsNut5Nk6W8Myb6HE5/view)
  - [Feb 2024 Mid-Sem (`EAEPC20`)](https://drive.google.com/file/d/1EwwIEMXz_lq60bRwta40SDtbqXlJAXNV/view) | [Apr–May 2024 End-Sem (`EAEPC20`)](https://drive.google.com/file/d/1LyXVjxHTg-Y1NGC6npQMyinV475Jrcy_/view)
