# Detailed Syllabus & Exam Guide: Microprocessors & Computer Architecture

- **Course Codes**: `EAEPC404` (NEP Scheme) / `EACPC12` (2019 Scheme)
- **Semester**: IV (B.Tech ECAM — NSUT East Campus)
- **Pre-Requisites**: Digital Circuits & Systems (`EAEPC305` / `EAEPC08`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from Mid-Sem Feb 2025/2026 & End-Sem 2025/2026 `EAEPC404` / `EACPC12` CO-tagged East Campus exams)*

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

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally in [`Extracted_Contents/Engineering-Books/Computer Architecture/`](../../../Engineering-Books/Computer%20Architecture/)**:
  - William Stallings, *Computer Organization and Architecture*, 8th Ed. (`William Stallings - Computer Organization and Architecture, Designing for Performance [8th Edition] (2011).pdf`)
  - John L. Hennessy & David A. Patterson, *Computer Architecture: A Quantitative Approach*, 4th & 5th Ed.
  - Randal E. Bryant & David R. O'Hallaron, *Computer Systems: A Programmer's Perspective*, 3rd Ed.
- **Additional Standard Text**: A. K. Ray & K. M. Bhurchandi, *Advanced Microprocessors and Peripherals*; M. Morris Mano, *Computer System Architecture* (for Pass-1/2, instruction cycle, hardwired/microprogrammed control, Booth's).

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202026.pdf) (`p-09`, `EAEPC404`)
  - [`B.TECH - END SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202026.pdf) (`p-30`–`p-31`, `EAEPC404`)
  - [`End-Sem, (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/End-Sem,%20%282025%29.pdf) (`p-065`–`p-066`, `EACPC12` Reappear)
  - [`MID-Sem. (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/MID-Sem.%20%282025%29.pdf) (`p-44` `EAEPC404` NEP, `p-45` `EACPC12` Old)
- **Google Drive Direct Links**:
  - [Feb 2026 Mid-Sem (`EAEPC404`)](https://drive.google.com/file/d/1YQhxSjeM6NwCV33IoDoONhlek3a84NV9/view)
  - [Feb 2024 Mid-Sem (`EACPC12`)](https://drive.google.com/file/d/1qOirwjxgJs6f1C6pPHXxuMBksWMxt5Oc/view) | [Apr–May 2024 End-Sem (`EACPC12`)](https://drive.google.com/file/d/1RHxHSP56C2UR-4jljXFHMAlp4QZNdAjF/view)
