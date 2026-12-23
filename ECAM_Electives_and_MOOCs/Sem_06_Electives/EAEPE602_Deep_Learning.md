# Discipline Elective: Deep Learning

- **Course Codes**: `EAEPE602` (NEP Scheme) / `EAEPE20` (2019 Scheme)
- **Typical Semester**: VI (B.Tech ECAM — NSUT East Campus)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from NSUT East Campus Mid-Sem Feb 2026 `EAEPE602` and End-Sem April–May 2025/2026 `EAEPE602` & `EAEPE20` CO-tagged exams)*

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

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally**: [`Extracted_Contents/Engineering-Books/Machine Learning/Manaswi - Deep Learning with Applications Using Python, Chatbots and Face, Object, and Speech Recognition with Tensorflow and Keras.pdf`](../../../Engineering-Books/Machine%20Learning/Manaswi%20-%20Deep%20Learning%20with%20Applications%20Using%20Python%2C%20Chatbots%20and%20Face%2C%20Object%2C%20and%20Speech%20Recognition%20with%20Tensorflow%20and%20Keras.pdf)
- **Standard Text**: Ian Goodfellow, Yoshua Bengio & Aaron Courville, *Deep Learning*, MIT Press; François Chollet, *Deep Learning with Python*.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202026.pdf) (`p-58` `EAEPE602`)
  - [`B.TECH - END SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202026.pdf) (`p-04` `EAEPE602`)
  - [`End-Sem, (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/End-Sem,%20%282025%29.pdf) (`p-080` `EAEPE20`)
- **Google Drive Links**:
  - [Feb 2026 Mid-Sem (`EAEPE602`)](https://drive.google.com/file/d/1amZ7KJLpXpPpHw0X6Xn6gQM8lhErfh7N/view)
  - [Feb 2024 Mid (`EAEPE20`)](https://drive.google.com/file/d/1tvoUAwSiQVdFDxbzlYW-M6gunPpC2MOB/view) | [Apr–May 2024 End (`EAEPE20`)](https://drive.google.com/file/d/161SwqsupnSGdNHKiACW11jfiDqT_IOhT/view)
