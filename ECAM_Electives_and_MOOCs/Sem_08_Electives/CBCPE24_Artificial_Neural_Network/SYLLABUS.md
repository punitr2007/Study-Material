# CBCPE24: Artificial Neural Network

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | CBCPE24 |
| Other codes | none seen. Shared with B.Tech CSDA Semester VI; the 2026 papers name ECAM 8th Sem (EG) |
| Semester | VIII, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 15 marks, end-sem 40 marks |

## Units and course outcomes

### Unit I (`CO1`): Biological Neurons, Perceptrons & Activation Functions
- Biological Neural Networks vs. Artificial Neural Networks (ANNs); characteristics distinguishing ANNs from conventional computing.
- **McCulloch–Pitts Neuron** model, logic gate synthesis numericals (`w1, w2`, threshold `theta`), and **ADALINE** network.
- Perceptron learning rule, linear separability, Cover's theorem on separability of patterns, and non-linear feature transformations.
- **Activation Functions**: Logistic Sigmoid, Hyperbolic Tangent (`tanh`), **ReLU**, and **Leaky ReLU** (vanishing gradient & dying ReLU issues).

### Unit II (`CO2`): Feedforward Neural Networks, Backpropagation & Training Dynamics
- **Multilayer Feedforward Neural Networks**: input/hidden/output weight-bias forward pass equations.
- **Backpropagation Algorithm**: error/loss functions, chain-rule gradient derivation, computational graphs.
- Hyperparameter tuning, **Overfitting vs. Underfitting**, **Vanishing Gradient Problem**, saddle point challenges, and greedy layer-wise pretraining.

### Unit III (`CO3`): Learning Paradigms, SVM, RBF & Self-Organizing Maps
- Supervised vs. Unsupervised vs. Reinforcement Learning paradigms.
- **Radial Basis Function (RBF) Networks**: structure and function approximation.
- **Support Vector Machines (SVM)** & kernel trick for non-linearly separable data.
- **Kohonen Self-Organizing Maps (SOM)** and deep learning regularization techniques (L1/L2, Dropout, Early Stopping).

### Unit IV (`CO4`): Convolutional Neural Networks (CNNs) & Vision Applications
- Convolution operation for spatial feature/edge detection, **sparse interactions**, parameter sharing, and equivariance.
- **Pooling** layers (Max/Average pooling) for translation/rotation invariance (e.g., handwritten digit recognition).
- End-to-end **Image Recognition** and object classification pipelines.

### Unit V (`CO5`): Recurrent Neural Networks (RNNs), Frameworks & Applied Deep Learning
- **Recurrent Neural Networks (RNNs)**: sequential data modeling, computational graphs with recurrent connections, Backpropagation Through Time (BPTT) gradients.
- NLP sequence processing and **Speech Recognition** applications.
- Modern frameworks comparison: **TensorFlow vs. Keras vs. PyTorch**; socio-technical ANN applications (rural employment, healthcare, automation).

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- S. Haykin, Neural Networks and Learning Machines
- [I. Goodfellow, Y. Bengio, A. Courville, Deep Learning. Free to read](https://www.deeplearningbook.org/)
- [A. Zhang et al., Dive into Deep Learning. Free](https://d2l.ai/)
- [M. Nielsen, Neural Networks and Deep Learning. Free](http://neuralnetworksanddeeplearning.com/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
