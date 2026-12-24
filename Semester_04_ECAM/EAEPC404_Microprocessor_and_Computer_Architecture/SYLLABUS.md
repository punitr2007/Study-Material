# EAEPC404: Microprocessors and Computer Architecture

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. **Official pages:** `EAEPC404_Official_NSUT_Pages.pdf` holds the NSUT ECAM Semester IV table and the NSUT ECE branch syllabus for the same course (ECECC12). NSUT has not published a separate ECAM text.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC404 |
| Other codes | EACPC12 (2019 scheme) |
| Semester | IV, B.Tech ECE (AI and ML), NSUT East Campus |
| L-T-P and credits | 3-0-2, 4 credits (official table, July 2024) |
| Marks | Mid-sem 20 marks, end-sem 50 marks, practical 30 marks |

## Units and course outcomes

### Unit I (`CO1`): Processor Fundamentals & 8086 Microprocessor Architecture
- **Architectural Paradigms**: Von Neumann vs. Harvard architecture.
- **Intel 8086 Internal Architecture**: BIU & EU blocks, instruction queue, pipelining.
- **Memory Segmentation**: Physical address computation (`Segment × 10H + Offset`), benefits.
- **8086 Bus & Operating Modes**: General bus operation cycle, **Minimum Mode** vs. **Maximum Mode**.
- **8086 Flag Register**: Status and control flags with examples.
- **8086 Assembly Language Programming**: Addressing modes, assembler directives (`DB`, `DW`, `ORG`, `ASSUME`, `END`), instructions (`ADD`, `SHL`, `XCHG`, `CMP`) and 8-bit/16-bit ALP problems.

### Unit II (`CO2`): Stack, Interrupts & Programmable Peripheral Interfacing
- **8086 Stack & Subroutines**: Stack segment, SP/SS behavior during `PUSH`/`POP`/`CALL`.
- **8255 Programmable Peripheral Interface (PPI)**: Block diagram, Modes (Mode 0, Mode 1, Mode 2), **BSR Mode control word** vs. **I/O Mode control word** numericals (bit set/reset word computation).
- Interfacing basics with 8086 I/O and memory.

### Unit III (`CO3`): Basic Computer Organization, Assemblers & Control Unit Design
- Instruction codes, formats, and complete **Instruction Cycle** (fetch, decode, indirect, execute); memory-reference vs. I/O instructions.
- **Assemblers**: Two-pass assembler design (Pass-1 symbol table, Pass-2 machine code translation).
- **Control Unit Design**: Hardwired control unit vs. **Microprogrammed control unit** (control memory, micro-instruction sequencing).

### Unit IV (`CO4`): Computer Arithmetic & Parallelism Foundations
- **Signed Arithmetic Algorithms**: **Booth's Multiplication Algorithm** (worked binary trace and justification for speed with signed 2's complement numbers).
- Fixed-point / floating-point ALU operations & pipelining concepts.

### Unit V (`CO5`): Memory Hierarchy & I/O Architecture
- **Memory Hierarchy**: Registers, Cache (mapping & locality of reference), Main Memory, Secondary storage — cost/speed/capacity justification.
- Virtual memory & DMA / I/O organization concepts.

## Recommended books

The printed titles come from the NSUT ECE syllabus for ECECC12. Links go to free, legal copies.

- D. V. Hall, Microprocessors and Interfacing, 2nd ed.
- B. B. Brey, The Intel Microprocessors
- M. M. Mano, Computer System Architecture, 3rd ed.
- D. A. Patterson, J. L. Hennessy, Computer Architecture: A Quantitative Approach
- W. Stallings, Computer Organization and Architecture
- V. Rajaraman, T. Radhakrishnan, Computer Organization and Architecture
- B. Govindarajulu, Computer Architecture and Organization
- J. E. Uffenbeck, 8086/8088 Design, Programming and Interfacing
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
