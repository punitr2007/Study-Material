# Detailed Syllabus & Exam Guide: Computer Networks

- **Course Codes**: `EAEPC602` (NEP Scheme) / `EAEPC19` (2019 Scheme) *(Cross-listed ECE code: `ECECC602`/`ECECC19`)*
- **Semester**: VI (B.Tech ECAM — NSUT East Campus)
- **Structure & Credits**: `3L-0T-2P` | **4 Credits**
- **Pre-Requisites**: Communication Engineering (`EAEPC405`)
- **Exam Pattern Verified**: Mid-Sem `1.5h` (`20` marks NEP / `15` Old); End-Sem `3h` (`50` marks NEP / `40` Old)

---

## Verified Unit & Course Outcome (CO) Breakdown
*(Reconstructed directly from NSUT East Campus Mid-Sem 2025/2026 & End-Sem 2025/2026 `EAEPC602` & `EAEPC19` CO-tagged exams)*

### Unit I (`CO1`): Network Architectures, Devices & Physical/MAC Foundations
- Network performance parameters (bandwidth, throughput, latency/delay, jitter, packet loss).
- Network hardware devices & layer operation: **Repeater, Hub, Bridge, Switch, Router, Gateway**.
- Reference Models: **OSI 7-layer Model** (detailed layer duties e.g., Presentation vs. Application, Data Link, Transport) vs. **TCP/IP Model**.
- **IEEE 802.3 Ethernet** frame format and LAN characteristics.

### Unit II (`CO2`): Data Link Layer, Error Control & Multiple Access
- Data Link responsibilities; Character-oriented vs. Bit-oriented framing (**HDLC** frame formats).
- **Error Detection & Correction**: Parity, Checksum, **Cyclic Redundancy Check (CRC)** generator polynomial calculations.
- **Flow & Error Control Protocols**: Simplex Stop-and-Wait, **Stop-and-Wait ARQ**, **Sliding Window ARQ** (Go-Back-N & **Selective Repeat ARQ** send/receive windows & efficiency).
- **Medium Access Control (MAC)**: Pure/Slotted **ALOHA** vulnerability/throughput, **CSMA** (1-persistent, non-persistent, p-persistent), **CSMA/CD**, CDMA basics.

### Unit III (`CO3`): Switching, Multiplexing & Connection Setup
- **Switching Techniques**: Comparative analysis of **Circuit Switching, Message Switching, and Packet Switching** (Datagram vs. Virtual Circuit); Multi-stage Space/Time Division Switching Networks.
- **Multiplexing & Carrier Standards**: FDM, WDM, TDM, **T1 and E1** digital carrier hierarchies.

### Unit IV (`CO4`): Network Layer & Routing
- IPv4 & IPv6 addressing, CIDR, Subnetting numericals.
- **Routing Algorithms**: **Distance Vector Routing** (RIP / Bellman–Ford, count-to-infinity) vs. **Link State Routing** (OSPF / Dijkstra — routing table building & LSP flooding).

### Unit V (`CO5`): Transport & Application Layers
- **TCP** segment header fields, **Three-Way Handshake** connection establishment & teardown.
- **TCP Flow & Congestion Control**: Additive Increase Multiplicative Decrease (AIMD), **Slow Start & Congestion Avoidance**, Fast Retransmit/Recovery.
- UDP & Application Layer Protocols: **DNS, HTTP/HTTPS, SMTP, IMAP, FTP**.

---

## Suggested Textbooks & Local Repository Resources
- **Available Locally in [`Extracted_Contents/Engineering-Books/Computer Networking/`](../../../Engineering-Books/Computer%20Networking/)**:
  - **Andrew S. Tanenbaum & David J. Wetherall**, *Computer Networks*, 5th Ed. (`Data and Computer Communications/Andrew S, David J - Computer Networks [5th Edition].pdf`)
  - **Behrouz A. Forouzan**, *Data Communications and Networking* (`Data and Computer Communications/Behrouz A. Forouzan - Data Communications and Networking.pdf`)
  - **William Stallings**, *Data and Computer Communications*, 10th Ed. (`Data and Computer Communications/William Stallings - Data and Computer Communmications [10th Edition].pdf`)
  - `Adolfo Rodriguez - TCP IP Tutorial and Overview.pdf`
- **Also in [`Cyber Security/`](../../../Engineering-Books/Cyber%20Security/)**: `computer_networks_a_systems_approach_5th_ed.pdf` *(Peterson & Davie)*.
- **Additional Standard Text**: James F. Kurose & Keith W. Ross, *Computer Networking: A Top-Down Approach*.

---

## Verified Past Year Question Papers
- **Local Merged Bundles**:
  - [`B.TECH - MID SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20MID%20SEMESTER%20-%202026.pdf) (`p-32` `EAEPC602`)
  - [`B.TECH - END SEMESTER - 2026.pdf`](../../../Drive_Downloads/NSUT_East_Papers/B.TECH%20-%20END%20SEMESTER%20-%202026.pdf) (`p-17` `EAEPC602`)
  - [`End-Sem, (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/End-Sem,%20%282025%29.pdf) (`p-028` `EAEPC19`)
  - [`MID-Sem. (2025).pdf`](../../../Drive_Downloads/NSUT_East_Papers/MID-Sem.%20%282025%29.pdf) (`p-21` `EAEPC19`)
- **Google Drive Direct Links**:
  - [Feb 2026 Mid-Sem (`EAEPC602`)](https://drive.google.com/file/d/1KYEFGcbOcg9GthrLt2Ulur9QlMp_8EhO/view)
  - [Feb 2024 Mid-Sem (`EAEPC19`)](https://drive.google.com/file/d/1EYSZbQR1nNdgjAp3PtVqccVQT_zCSRGq/view) | [Apr–May 2024 End-Sem (`EAEPC19`)](https://drive.google.com/file/d/1WAfxjN-PlY_LPgiJ92lSZGze0ELSez7c/view)
