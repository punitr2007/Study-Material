# Detailed Syllabus & Exam Guide: Embedded System Design

- **Course Codes**: `EAEPC504` (NEP Scheme) / `EAEPC17` (2019 Scheme)
- **Semester**: V (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-0T-2P` | **4 Credits**
- **Pre-Requisites**: Digital Circuits & Systems (`EAEPC305`), Microprocessors & Computer Architecture (`EAEPC404`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from Mid-Sem Sept 2025 `EAEPC504` and Drive End-Sem Nov–Dec 2024 `EAEPC17` CO-tagged East Campus exams)*

### Unit I (`CO1`): Embedded Systems Fundamentals & Processor Technology
- Characteristics distinguishing embedded systems from generic computing systems (real-time constraints, power/area/cost limits, reactive behavior).
- **Design Metrics**: NRE cost, unit cost, size, performance, power consumption, flexibility, time-to-market.
- **Processor Technologies**: General-Purpose Processors (**GPP**), Application-Specific Instruction-Set Processors (**ASIP** — e.g., designing an array summer using custom datapath/controller), and Single-Purpose Processors (**ASIC**).
- IC Technologies (Full-custom, Semi-custom/Gate-array/Standard-cell, PLD/FPGA) & design productivity gap.

### Unit II (`CO2`): Microcontroller Ecosystem, Memory & Power Conditioning
- Classification of microcontrollers by bit-width (8-bit/16-bit/32-bit, commercial examples), Instruction Set Architecture (RISC vs. CISC), and Memory architecture (Harvard vs. Princeton/Von Neumann).
- **Memory Systems**: Flash/ROM, SRAM, EEPROM, processor–memory bus communication protocols & timing.
- Embedded system clock/reset circuits, ecosystem support blocks, **Linear Regulators vs. Switching Regulators**.

### Unit III (`CO3`): AVR Microcontroller Architecture & On-Chip Peripherals
- **AVR Architecture**: Register file, special pointer registers **`X, Y, Z`**, I/O Ports (`PORTx`, `PINx`, `DDRx` e.g. `DDRB`) and multi-function pin configurations.
- **Internal EEPROM in AVR**: Control & address/data registers (`EEAR`, `EEDR`, `EECR`) and read/write sequences.
- **Serial Interfaces**: **TWI (I2C)**, SPI, UART/USART bus interfacing.
- Interrupt system and ADC peripheral programming.

### Unit IV (`CO4`): Timers & Real-Time Operating Systems (RTOS)
- **AVR Timers**: Detailed architecture & modes of **`Timer0` (`TCNT0`, `TCCR0`)** (Normal, CTC, PWM modes, prescaling).
- **RTOS Fundamentals**: **Hard vs. Soft Real-Time Systems**, temporal parameters (release time, execution time $C_i$, period $T_i$, deadline $D_i$).
- **Task Scheduling Algorithms**: Off-line vs. On-line scheduling; **Rate Monotonic Scheduling (RMS)** feasibility & constructing Gantt charts (e.g., $T_1(4,1), T_2(5,2), T_3(20,5)$); Earliest Deadline First (EDF); Priority Inversion & Semaphores.

### Unit V (`CO5`): Low-Power Design, Hardware–Software Codesign & Embedded Security
- Hardware–Software partitioning & co-simulation.
- Low-power sleep modes & dynamic power management.
- **Embedded System Security**: Threat vectors (side-channel, firmware extraction, physical tampering, replay/MITM), secure boot, encryption in constrained devices, and IoT edge-node security.

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally in [`Extracted_Contents/Engineering-Books/Arduino (Robotics)/`](../../../Engineering-Books/Arduino%20%28Robotics%29/)**:
  - `Bayle - C Programming for Arduino.pdf` *(ATmega328P / AVR-C bare-metal register programming)*
  - `Electronics Cookbook - Recipes with Arduino and Raspberry Pi - Simon Monk.pdf`
  - `Javed - Building Arduino Projects for the Internet of Things.pdf`
- **Standard Texts**:
  1. Frank Vahid & Tony Givargis, *Embedded System Design: A Unified Hardware/Software Introduction*, Wiley *(matches GPP/ASIC/ASIP & array summer design metrics directly!)*.
  2. Raj Kamal, *Embedded Systems: Architecture, Programming and Design*, McGraw-Hill.
  3. Muhammad Ali Mazidi, Sarmad Naimi & Sepehr Naimi, *The AVR Microcontroller and Embedded Systems Using Assembly and C*, Pearson *(matches AVR `X,Y,Z`, `DDRB`, `TCNT0`, EEPROM questions!)*.
  4. Jane W. S. Liu, *Real-Time Systems* / Giorgio Buttazzo *(for RMS/EDF scheduling)*.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2025.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202025.pdf) (`p-21`, `EAEPC504`)
- **Google Drive Direct Links (`EAEPC17`)**:
  - [Sept 2024 Mid-Sem (`EAEPC17`)](https://drive.google.com/file/d/14-i4JvxOY2HWOmmTlK4Ds7I-5a7EM59e/view) | [Nov–Dec 2024 End-Sem (`EAEPC17`)](https://drive.google.com/file/d/1pb3o0GA0o5ZsO4hF9WeYqvE6XBlY6HE0/view)
  - [2023 Mid-Sem (`EAEPC17`)](https://drive.google.com/file/d/1fp-bSVS2DufqMXoZKbnUTpve99hckxuD/view) | [2023 End-Sem (`EAEPC17`)](https://drive.google.com/file/d/13MPyGm2ES4Xf4md7EsC8BFiNQhd5yrRR/view)
