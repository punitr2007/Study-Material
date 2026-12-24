# EAEPE502: Information Theory and Secrecy Analysis with ML

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPE502 |
| Other codes | EAEPE02 (2019 scheme) |
| Semester | V, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

### Unit I (`CO1`): Entropy and source coding
- Self-information, entropy of a discrete memoryless source with its upper and lower bounds, joint and conditional entropy.
- **Differential entropy** of continuous variables (uniform, Gaussian), average mutual information $I(X;Y) = H(X) - H(X|Y)$.
- Prefix and uniquely decodable codes, **Kraft–McMillan inequality**, average codeword length and coding efficiency.
- **Huffman** coding (with variance of codeword length) and **Lempel–Ziv** encoding and decoding of a bit stream.

### Unit II (`CO2`): Channels and capacity
- Discrete memoryless channels: transition matrix, output probabilities, mutual information.
- Capacity of the noiseless binary channel and the **binary symmetric channel**.
- **Shannon–Hartley** law $C = B\log_2(1 + \text{SNR})$ for the band-limited Gaussian channel, bandwidth against SNR trade-off, Shannon limit.
- Entropies $H(X), H(Y), H(X|Y), H(Y|X)$ from a joint probability matrix.

### Unit III (`CO3`): Statistical inference
- **Hypothesis testing**: composite hypothesis, level of significance, power of a test, likelihood ratio and **MAP** test with decision regions.
- **Maximum likelihood estimation** for binomial, Poisson and normal samples.
- **Monte Carlo** estimation: estimator for an integral, absolute and relative error, advantages and limits.
- Gaussian mixture with two components (one update of the means), Occam's razor and model selection.

### Unit IV (`CO4`): Machine learning
- Simple and multiple **linear regression**, gradient descent on the mean square error.
- **Support vector machines**: hard and soft margin, optimal hyperplane, kernel functions.
- Neural network classifiers: activation functions, cross-entropy error as maximum likelihood, performance measures for classification and regression.

### Unit V (`CO5`): Cryptography and secrecy
- Classical ciphers: multiplicative, affine and **Vigenère**; monoalphabetic against polyalphabetic substitution.
- **DES** with generation of the 16 subkeys, and its drawbacks; **IDEA**.
- Public key methods: **RSA** key generation, encryption and decryption, secure key distribution.

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- T. M. Cover, J. A. Thomas, Elements of Information Theory
- R. Bose, Information Theory, Coding and Cryptography
- W. Stallings, Cryptography and Network Security
- [D. MacKay, Information Theory, Inference and Learning Algorithms. Free](https://www.inference.org.uk/mackay/itila/)
- [A. Menezes et al., Handbook of Applied Cryptography. Free](https://cacr.uwaterloo.ca/hac/)
- [T. Hastie, R. Tibshirani, J. Friedman, The Elements of Statistical Learning. Free](https://hastie.su.domains/ElemStatLearn/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
