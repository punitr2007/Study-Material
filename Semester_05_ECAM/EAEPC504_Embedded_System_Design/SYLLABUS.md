# EAEPC504: Embedded System Design

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC504 |
| Other codes | EAEPC17 (2019 scheme) |
| Semester | V, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- F. Vahid, T. Givargis, Embedded System Design
- Raj Kamal, Embedded Systems
- M. A. Mazidi, S. Naimi, The AVR Microcontroller and Embedded Systems
- J. W. S. Liu, Real-Time Systems
- [E. Lee, S. Seshia, Introduction to Embedded Systems. Free](https://ptolemy.berkeley.edu/books/leeseshia/)
- [Mastering the FreeRTOS Real Time Kernel. Free](https://www.freertos.org/Documentation/02-Kernel/07-Books-and-manual/01-RTOS_book)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
