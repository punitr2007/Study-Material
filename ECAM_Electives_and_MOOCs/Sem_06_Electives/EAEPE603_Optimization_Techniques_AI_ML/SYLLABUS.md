# EAEPE603: Optimization Techniques in AI and ML

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPE603 |
| Other codes | EAEPE21 (2019 scheme) |
| Semester | VI (also seen in VIII), B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- X.-S. Yang, Nature-Inspired Optimization Algorithms
- E.-G. Talbi, Metaheuristics: From Design to Implementation
- [S. Boyd, L. Vandenberghe, Convex Optimization. Free](https://web.stanford.edu/~boyd/cvxbook/)
- [S. Luke, Essentials of Metaheuristics. Free](https://cs.gmu.edu/~sean/book/metaheuristics/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
