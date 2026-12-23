# Detailed Syllabus & Exam Guide: Soft Computing

- **Course Codes**: `EAEPC503` (NEP Scheme) / `EAEPC16` (2019 Scheme)
- **Semester**: V (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-0T-2P` | **4 Credits**
- **Pre-Requisites**: Mathematics for Machine Learning (`EPMTC301`), Machine Learning & AI (`EAEPC401`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from Mid-Sem Sept 2025 `EAEPC503` and Drive End-Sem Nov–Dec 2023 `EAEPC16` CO-tagged East Campus exams)*

### Unit I (`CO1`): Introduction to Soft Computing vs. Hard Computing
- Constituents of Soft Computing: Fuzzy Logic, Artificial Neural Networks, Evolutionary Computation (Genetic Algorithms), Probabilistic Reasoning.
- Characteristics distinguishing Soft Computing (tolerance for imprecision, uncertainty, partial truth, approximation) from traditional Hard Computing.
- Real-world applications (weather forecasting, stock analysis, medical diagnosis, decision control).

### Unit II (`CO2`): Fuzzy Set Theory, Operations, Inference & Defuzzification
- Classical crisp sets vs. Fuzzy sets; Membership Functions (Triangular, Trapezoidal, Gaussian, Sigmoidal).
- Set-theoretic properties & operations: **Support, Core, Normality, Crossover point, Cardinality, Singleton, $\alpha$-cut**, concentration & dilation, Union, Intersection, Complement.
- Fuzzy Relations, Fuzzy Rules (`IF x is A AND y is B OR z is C THEN w is D`), Compositional Rule of Inference, Mamdani/Sugeno Fuzzy Logic Controllers (e.g., washing machine controller design).
- **Defuzzification Techniques**: **Centroid (Center of Gravity)**, Weighted Average, Mean of Maxima, Bisector.

### Unit III (`CO3`): Genetic Algorithms (GAs)
- Biological inspiration & basic GA framework: Population, Chromosomes, Encoding (Binary, Real-valued, Permutation), Fitness Function evaluation.
- Selection mechanisms (Roulette Wheel, Tournament, Rank Selection).
- Genetic Operators: **Crossover** (Single-point, Two-point, Uniform) and **Mutation**, exploration vs. exploitation effects.
- Numerical single-objective function optimization using GA (e.g., maximize $f(x) = x\sin(10\pi x) + 1$ over $[0,1]$).

### Unit IV (`CO4`): Multi-Objective Optimization & Evolutionary Algorithms (MOEA)
- Conflict between multiple objectives & **Pareto Optimality** (Dominance, Pareto front, Pareto optimal set).
- **Multi-Objective Evolutionary Algorithms (MOEAs)**: Structure, elitism, fitness assignment & diversity preservation (NSGA-II concepts).
- **Non-Pareto vs. Pareto-based Approaches** (VEGA, weighted sum, epsilon-constraint methods).

### Unit V (`CO5`): Artificial Neural Networks & Neuro-Fuzzy Hybrid Systems
- Biological neuron vs. artificial neuron (McCulloch-Pitts, Perceptron).
- Supervised vs. Unsupervised neural learning.
- **Activation Functions**: Sigmoid, Tanh, ReLU, Linear, Step — properties & gradient behavior.
- **Multilayer Feedforward Networks & Backpropagation Algorithm**: Error gradient propagation & weight update rules.
- Hybrid Soft Computing architectures (**ANFIS** — Adaptive Neuro-Fuzzy Inference System, GA-tuned neural nets).

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally in [`Extracted_Contents/Engineering-Books/Machine Learning/`](../../../Engineering-Books/Machine%20Learning/)**:
  - Neural Network & Deep Learning foundations (`Pattern Recognition and Machine Learning`, `Introduction to Machine Learning`).
- **Standard Texts**:
  1. S. N. Sivanandam & S. N. Deepa, *Principles of Soft Computing*, Wiley India.
  2. J. S. R. Jang, C. T. Sun & E. Mizutani, *Neuro-Fuzzy and Soft Computing*, Prentice Hall.
  3. S. Rajasekaran & G. A. V. Pai, *Neural Networks, Fuzzy Logic and Genetic Algorithms: Synthesis and Applications*, PHI.
  4. Kalyanmoy Deb, *Multi-Objective Optimization using Evolutionary Algorithms*, Wiley *(CO4 reference)*.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2025.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202025.pdf) (`p-23`, `EAEPC503`)
- **Google Drive Direct Links (`EAEPC16`)**:
  - [Sept 2024 Mid-Sem (`EAEPC16`)](https://drive.google.com/file/d/1RUaLtZbjIxEMg9-wpQX5gNHHfMgfhepH/view) | [Nov–Dec 2024 End-Sem (`EAEPC16`)](https://drive.google.com/file/d/1nYwo1V8zmx2JdlI3aal0hkx4m_ryQRbW/view)
  - [2023 Mid-Sem (`EAEPC16`)](https://drive.google.com/file/d/1SG_gHMShYvC665tWF5Swa2G_4oMcyjij/view) | [Nov–Dec 2023 End-Sem (`EAEPC16`)](https://drive.google.com/file/d/1A1yeg8eLRF355VSZfDutzVOBq77eJQSS/view)
