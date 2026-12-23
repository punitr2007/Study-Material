# EAEPC503: Soft Computing

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC503 |
| Other codes | EAEPC16 (2019 scheme) |
| Semester | V, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- S. N. Sivanandam, S. N. Deepa, Principles of Soft Computing, Wiley
- J. S. R. Jang, C. T. Sun, E. Mizutani, Neuro-Fuzzy and Soft Computing
- S. Rajasekaran, G. A. V. Pai, Neural Networks, Fuzzy Logic and Genetic Algorithms
- K. Deb, Multi-Objective Optimization using Evolutionary Algorithms
- [S. Luke, Essentials of Metaheuristics. Free](https://cs.gmu.edu/~sean/book/metaheuristics/)
- [M. Nielsen, Neural Networks and Deep Learning. Free](http://neuralnetworksanddeeplearning.com/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
