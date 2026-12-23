# Detailed Syllabus & Exam Guide: Control Systems

- **Course Codes**: `EAEPC603` (NEP Scheme) / `EAEPC18` (2019 Scheme)
- **Semester**: VI (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-0T-2P` (standard core structure) | **4 Credits**
- **Pre-Requisites**: Signals & Systems (`EAEPC302`), Active/Network Analysis (`EAEPC01`/`201`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from Mid-Sem 2025/2026 & End-Sem 2024/2025/2026 `EAEPC603` & `EAEPC18` CO-tagged East Campus exams)*

### Unit I (`CO1`): System Modeling, Analogies, Block Diagrams & Signal Flow Graphs
- Open-loop vs. Closed-loop control systems, feedback gain reduction & sensitivity, Time-Invariant vs. Time-Varying systems.
- **Physical System Modeling**: Translational & Rotational mechanical systems differential equations; electrical RLC networks ($V_o(s)/V_i(s)$).
- **Force–Voltage, Force–Current, Torque–Voltage, Torque–Current Analogies** for multi-mass mechanical systems.
- **Block Diagram Reduction** techniques & **Signal Flow Graphs (SFG)** using **Mason's Gain Formula** (including from state equations $\dot{x}_1, \dot{x}_2$).

### Unit II (`CO2`): Time-Domain Analysis & Classical Controllers
- Standard test signals (Step, Ramp, Impulse); Type-0/1/2 systems, static error coefficients ($K_p, K_v, K_a$), and steady-state error.
- **Second-Order System Analysis**: Derivation of under-damped unit step and unit impulse responses; $\omega_n, \zeta$, delay time, rise time, peak time, settling time, % peak overshoot, and **Tachometer Feedback** / derivative feedback numericals.
- System identification from time response $c(t)$.
- **P, PI, PD, and PID Controllers**: Comparative control actions & effect on transient/steady-state performance.

### Unit III (`CO3`): Stability Analysis in $s$-Domain & Frequency Domain
- **Routh–Hurwitz Stability Criterion**: Range of $K$ for stability, marginal stability gain $K_{mar}$, frequency of sustained oscillations $\omega$.
- **Root Locus Technique**: Complete construction rules (branches, asymptotes, centroid, breakaway/break-in points, angles of departure/arrival, $j\omega$-axis crossings) and stability range of $K$.
- **Frequency Response Plots**:
  - **Bode Magnitude & Phase Plots**: Determining Gain Margin, Phase Margin, Gain Crossover Frequency $\omega_{gc}$, Phase Crossover Frequency $\omega_{pc}$.
  - **Polar Plots & Nyquist Stability Criterion**: Contour mapping ($N = P - Z$) and closed-loop stability determination.

### Unit IV (`CO4` / `CO5`): Compensators, State-Space Analysis & Intelligent Control
- **Phase-Lead, Phase-Lag, and Lead-Lag Compensators**: Physical networks, Bode/root-locus design effects, and applications.
- **State-Variable Analysis**: State-space representation $(\dot{\mathbf{x}} = \mathbf{A}\mathbf{x} + \mathbf{B}\mathbf{u}, \; \mathbf{y} = \mathbf{C}\mathbf{x})$, derivation from transfer functions/differential equations, **State Transition Matrix ($\Phi(t) = e^{\mathbf{A}t} = \mathcal{L}^{-1}\{(s\mathbf{I}-\mathbf{A})^{-1}\}$)**, **Controllability & Observability**.
- **Fuzzy Control Systems** *(tested in `EAEPC18` End-Sem April–May 2024 Q5 alongside compensators & state-space)*: Practical fuzzy feedback controller operation.

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally in [`Extracted_Contents/Gate/02_Standard_Textbooks_by_Subject/07_Control_Systems/`](../../../Gate/02_Standard_Textbooks_by_Subject/07_Control_Systems/)**:
  - `Norman Nise - Control Systems Engineering Solution Manual.pdf`
  - `Control Systems Comprehensive Notes.pdf`
  - `Control Systems Gate Notes Part 2.pdf`
  - `Nyquist Plots and Frequency Response Guide.pdf`
- **Additional Standard Texts**:
  1. I. J. Nagrath & M. Gopal, *Control Systems Engineering*, New Age International.
  2. Katsuhiko Ogata, *Modern Control Engineering*, Prentice Hall.
  3. M. Gopal, *Control Systems: Principles and Design*, McGraw-Hill.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202026.pdf) (`p-28` `EAEPC18`)
  - [`B.TECH - END SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202026.pdf) (`p-10`–`p-11` `EAEPC18` Backlog)
  - [`MID-Sem. (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/MID-Sem.%20%282025%29.pdf) (`p-14` `EAEPC18`)
  - [`End-Sem, (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/End-Sem,%20%282025%29.pdf) (`p-047`–`p-048` `EAEPC18`)
- **Google Drive Direct Links**:
  - [Feb–Mar 2026 Mid-Sem (`EAEPC603`)](https://drive.google.com/file/d/18DbAW0pPhk2OGYUhj3LQ8fufaXYfnH4q/view) | [Feb–Mar 2026 Mid-Sem (`EAEPC18`)](https://drive.google.com/file/d/1YyIpUCmJlMRYoDzHQqp_5-ohWZsDbjD0/view)
  - [Apr–May 2024 End-Sem (`EAEPC18`)](https://drive.google.com/file/d/1N3NMhgTzJ_frZzSAg2OWUwbdroFZ436x/view)
