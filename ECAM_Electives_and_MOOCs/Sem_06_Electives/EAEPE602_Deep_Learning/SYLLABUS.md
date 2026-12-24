# EAEPE602: Deep Learning

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPE602 |
| Other codes | EAEPE20 (2019 scheme) |
| Semester | VI, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

### Unit I (`CO1`): Biological Neurons, Perceptron & Feedforward ANNs
- Biological neuron signal transmission vs. artificial neuron models (**McCulloch–Pitts** vs. **Perceptron**).
- **Perceptron Training Rule**: numerical weight updates, decision boundary, limitations (linear separability — **XOR problem** and solving with Multi-Layer Perceptrons).
- Single-layer vs. Deep Feedforward Neural Networks; **MNIST handwritten digit recognition** case study.

### Unit II (`CO2`): Training Optimization, Normalization & Regularization
- Loss landscapes & **Gradient Descent** (numerical multi-iteration updates) + **Adam Optimization** (first/second moment updates).
- Activation functions & **Backpropagation Algorithm** using the chain rule (hidden layer activation & gradient computation).
- **Normalization**: **Batch Normalization** numericals (mean, variance, scaling $\gamma$, shifting $\beta$, stability $\epsilon$).
- **Regularization**: Overfitting prevention via **Dropout** and **DropConnect** (plus L1/L2, early stopping).

### Unit III (`CO3`): Convolutional Neural Networks (CNNs)
- Convolution ($3\times3$ filter output numericals, stride, padding) and **Pooling** operations (max/avg pooling).
- Classic CNN Architectures: **LeNet** and **AlexNet** (structure, ReLU, local response normalization, parameter reduction).

### Unit IV (`CO4`): Sequence Modeling (RNN, LSTM & GRU)
- Vanishing/exploding gradients in vanilla RNNs.
- **Long Short-Term Memory (LSTM)**: Forget, input, output gates and cell state flow.
- **Gated Recurrent Unit (GRU)**: Update and reset gates, parameter/complexity reduction vs. LSTM.

### Unit V (`CO5`): Deep Learning Frameworks & Applied Vision/Speech Tasks
- Comparative comparison of frameworks: **TensorFlow, Keras, and PyTorch** (eager vs. graph execution, autograd, deployment).
- End-to-end applications: **Object Detection in Images** and **Speech Recognition** pipelines.

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- [I. Goodfellow, Y. Bengio, A. Courville, Deep Learning. Free to read](https://www.deeplearningbook.org/)
- [A. Zhang et al., Dive into Deep Learning. Free](https://d2l.ai/)
- [M. Nielsen, Neural Networks and Deep Learning. Free](http://neuralnetworksanddeeplearning.com/)
- F. Chollet, Deep Learning with Python
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
