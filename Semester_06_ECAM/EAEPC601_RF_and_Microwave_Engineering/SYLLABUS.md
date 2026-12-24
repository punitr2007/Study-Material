# EAEPC601: RF and Microwave Engineering

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC601 |
| Other codes | EAEPC20 (2019 scheme) |
| Semester | VI, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- D. M. Pozar, Microwave Engineering, Wiley
- S. Y. Liao, Microwave Devices and Circuits
- R. E. Collin, Foundations for Microwave Engineering
- [M. Steer, Microwave and RF Design II: Transmission Lines. Free](https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_II_-_Transmission_Lines_%28Steer%29)
- [M. Steer, Microwave and RF Design III: Networks. Free](https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Microwave_and_RF_Design_III_-_Networks_%28Steer%29)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
