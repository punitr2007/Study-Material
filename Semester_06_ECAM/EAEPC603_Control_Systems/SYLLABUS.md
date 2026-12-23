# EAEPC603: Control Systems

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC603 |
| Other codes | EAEPC18 (2019 scheme) |
| Semester | VI, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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
- **Fuzzy Control Systems**: Practical fuzzy feedback controller operation.

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- I. J. Nagrath, M. Gopal, Control Systems Engineering
- K. Ogata, Modern Control Engineering
- N. S. Nise, Control Systems Engineering
- [K. Astrom, R. Murray, Feedback Systems. Free](https://fbswiki.org/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
