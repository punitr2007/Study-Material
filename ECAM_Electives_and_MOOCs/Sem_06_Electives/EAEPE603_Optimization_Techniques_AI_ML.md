# Discipline Elective: Optimization Techniques in AI & ML

- **Course Codes**: `EAEPE603` (NEP Scheme) / `EAEPE21` (2019 Scheme)
- **Semesters Offered**: VI (Regular ECAM) & VIII (ECAM Re-offering, verified Apr–May 2026)
- **Structure & Credits**: `3L-0T-2P` | **4 Credits**
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from NSUT East Campus Mid-Sem Feb–Mar 2025/2026 & End-Sem Apr–May 2025/2026 `EAEPE603` & `EAEPE21` CO-tagged exams)*

### Unit I (`CO1`): Foundations of Mathematical & ML Optimization
- Utility of optimization in engineering, decision-making & ML parameter tuning.
- Classification of optimization problems (linear/nonlinear, constrained/unconstrained, convex/non-convex, deterministic/stochastic, single/multi-objective).
- **No Free Lunch (NFL) Theorem**: Implications (no single universal optimizer excels on all problems).
- Exact vs. Heuristic vs. **Metaheuristic Algorithms**.
- **Gradient Descent Family**: Learning rate ($\eta$) effects, **Saddle Points**, **Batch vs. Mini-Batch vs. Stochastic Gradient Descent (SGD)** (epoch/iteration math & weight update numericals).

### Unit II (`CO2`): Single-Solution Metaheuristics & Exploration vs. Exploitation
- Global vs. Local Optima and strategies to escape local optima.
- **Exploration (Diversification) vs. Exploitation (Intensification)** across GA, PSO, and SA.
- **Simulated Annealing (SA)**: Boltzmann acceptance probability, temperature schedule ($T_{k+1} = \alpha T_k$), worked minimization numericals (1D & 2D functions).

### Unit III (`CO3`): Evolutionary & Ant-Inspired Algorithms
- **Genetic Algorithms (GA)**: Binary/real representation, **Selection**, **Crossover** & **Mutation** operators/rates, pseudocode, **Adaptive Genetic Algorithms (AGA)**, numerical function maximization (e.g., $\max x^2$ on $[0,7]$).
- **Ant Colony Optimization (ACO)**: Pheromone trail updates, heuristic visibility $\eta_{ij}$, state transition probability numericals on weighted graphs.

### Unit IV (`CO4`): Swarm Intelligence Algorithms
- **Particle Swarm Optimization (PSO)**: Position/velocity update equations, cognitive ($c_1$) & social ($c_2$) hyperparameters, inertia weight ($\omega$), **PSO variants** (Global best gbest vs. Local best lbest, Constriction Factor, Adaptive Inertia), worked multi-particle numerical updates.

### Unit V (`CO5`): Constrained & Modern Hyperparameter Optimization in ML
- Metaheuristic hyperparameter tuning for deep networks & ML pipelines, constrained handling (penalty functions), comparative algorithm benchmarking.

---

## Suggested Textbooks & Local Resources
- **Math Prerequisites Locally**: `05_Mathematics_For_Machine_Learning_EPMTC301/` (Unit V Optimization & KKT).
- **Standard Texts**:
  1. Xin-She Yang, *Nature-Inspired Optimization Algorithms* / *Engineering Optimization*, Wiley.
  2. El-Ghazali Talbi, *Metaheuristics: From Design to Implementation*, Wiley.
  3. Stephen Boyd & Lieven Vandenberghe, *Convex Optimization*, Cambridge University Press.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202026.pdf) (`p-20` `EAEPE603`, `p-37` `EAEPE21`)
  - [`B.TECH - END SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202026.pdf) (`p-02` Sem 6 `EAEPE603`, `p-22` Sem 8 `EAEPE21`)
  - [`End-Sem, (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/End-Sem,%20%282025%29.pdf) (`p-097` `EAEPE21`)
  - [`MID-Sem. (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/MID-Sem.%20%282025%29.pdf) (`p-78` `EAEPE21`)
- **Google Drive Direct Links**:
  - [Feb 2026 Mid (`EAEPE603`)](https://drive.google.com/file/d/1if-QsRCNQ-iCSTSeGIOf9NvQU60rPqEM/view) | [Feb 2026 Mid (`EAEPE21`)](https://drive.google.com/file/d/1Anw4i12xsbb_vpxTBKw0wQG8U0gDstJI/view)
  - [Feb 2024 Mid (`EAEPE21`)](https://drive.google.com/file/d/1Zmz-08ApheKh-RYppvjhFHx7NH9uASdw/view) | [Apr–May 2024 End (`EAEPE21`)](https://drive.google.com/file/d/16zEGWGxdJcTyJUOqwbDlUUtHOPBnkeU3/view)
