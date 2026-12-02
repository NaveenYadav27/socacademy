# GRC Framework Library & Educational Control Crosswalk

> **Educational Mapping Disclaimer:** The framework references and cross-mappings below are educational GRC training crosswalks for Meridian FinTech. They do not constitute legal advice or formal certification determinations. Consult official standard publications and accredited auditors for formal certification.

## 1. Supported Frameworks (9 Total)
| Code | Framework | Version | Obligation Classification | Authority |
|---|---|---|---|---|
| `ISO27001` | ISO/IEC 27001:2022 | 2022 | Industry Standard (Certifiable ISMS) | ISO / IEC |
| `ISO27002` | ISO/IEC 27002:2022 | 2022 | Voluntary Implementation Guidance | ISO / IEC |
| `NISTCSF` | NIST Cybersecurity Framework 2.0 | 2.0 | Voluntary Risk Framework | NIST |
| `NIST80053` | NIST SP 800-53 Rev. 5 | Rev. 5 | Voluntary / US Federal Catalog | NIST |
| `SOC2` | SOC 2 Trust Services Criteria | 2017/2022 | Contractual Attestation | AICPA |
| `PCIDSS` | PCI DSS 4.0.1 | 4.0.1 | Contractual Card Network Standard | PCI SSC |
| `GDPR` | EU General Data Protection Regulation | 2016/679 | Binding Law / Regulation | European Union |
| `CISV8` | CIS Critical Security Controls v8 | v8.1 | Industry Best-Practice Standard | CIS |
| `COBIT2019` | COBIT 2019 Governance Framework | 2019 | Voluntary IT Governance Framework | ISACA |

## 2. Unified Control Crosswalk ("Test Once, Support Many" — Never Auto-Compliant)
| Internal Control | Mapped Requirements Across Frameworks | Live Compliance Rule |
|---|---|---|
| **CTL-001** IAM Least Privilege | `ISO27001 A.5.15`, `NISTCSF PR.AA-05`, `NIST80053 AC-6`, `SOC2 CC6.1`, `CISV8 CIS 5` | Currently `INEFFECTIVE` + `EVD-004 REJECTED` → mapped requirements stay **NON-COMPLIANT / PARTIAL** until remediated & retested. |
| **CTL-002** Phishing-Resistant MFA | `ISO27001 A.5.15`, `SOC2 CC6.1` | `EFFECTIVE` + `EVD-002 VERIFIED` + passing sample test. |
| **CTL-005** AWS KMS & TLS 1.3 | `ISO27002 8.24`, `PCIDSS Req 3.5`, `GDPR Art. 32` | `EFFECTIVE` + `EVD-003 VERIFIED` + passing sample test. |
| **CTL-006** 24×7 Sumo Logic SIEM | `ISO27001 A.8.16`, `NISTCSF DE.CM-01`, `NIST80053 AU-6`, `SOC2 CC7.2`, `PCIDSS Req 10.2` | `EFFECTIVE` + `EVD-005 VERIFIED` + passing sample test. |
| **CTL-007** Rapid7 + GHAS Vuln Mgmt | `ISO27001 A.8.8`, `NIST80053 RA-5`, `PCIDSS Req 6.3`, `CISV8 CIS 7` | `PARTIALLY_EFFECTIVE` (2 overdue Critical CVEs) → **PARTIALLY_COMPLIANT**. |
| **CTL-008** CI/CD PR & Secret Gate | `SOC2 CC8.1` | `PARTIALLY_EFFECTIVE` + `EVD-008 VERIFIED`. |
| **CTL-009** NIST IR & 72h Escalation | `ISO27002 5.24`, `NISTCSF RS.MI-01`, `GDPR Art. 33` | `EFFECTIVE` + `EVD-010 VERIFIED`. |
| **CTL-010** Immutable Backups | `ISO27002 8.13` | `EFFECTIVE` + `EVD-007 VERIFIED`. |
| **CTL-012** Vendor Due Diligence | `ISO27001 A.5.19`, `SOC2 CC9.2`, `GDPR Art. 35` | `PARTIALLY_EFFECTIVE` + `EVD-011 EXPIRED` → **PARTIALLY_COMPLIANT**. |
| **CTL-013** Netskope DLP & S3 Block | `NISTCSF GV.RM-01` | `PARTIALLY_EFFECTIVE` (remediation in progress). |
| **CTL-014** Security Awareness | `COBIT2019 EDM03` | `EFFECTIVE` + `EVD-009 VERIFIED`. |
