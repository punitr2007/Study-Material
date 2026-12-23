# EAEPC602: Computer Networks

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPC602 |
| Other codes | EAEPC19 (2019 scheme) |
| Semester | VI, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 20 marks, end-sem 50 marks |

## Units and course outcomes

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

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- A. S. Tanenbaum, D. J. Wetherall, Computer Networks
- B. A. Forouzan, Data Communications and Networking
- W. Stallings, Data and Computer Communications
- [L. Peterson, B. Davie, Computer Networks: A Systems Approach. Free](https://book.systemsapproach.org/)
- [J. Kurose, K. Ross, Computer Networking: A Top-Down Approach (free slides and labs)](https://gaia.cs.umass.edu/kurose_ross/)
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
