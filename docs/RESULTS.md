## Experimental Results (Generated from Locked Test Reports)

### Individual Agents (Locked Test Partitions)
| Agent | Dataset | N | PR-AUC | ROC-AUC | Brier | ECE | F1 | Human FPR |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Agent 1 (Stylometric SVM-RBF) | DAIGT V2 | 4,486 | 0.9826 | 0.9880 | 0.0378 | 0.0081 | 0.9355 | 0.0427 |
| Agent 2 (N-Gram LinearSVC) | HC3 | 6,500 | 0.9993 | 0.9995 | 0.0044 | 0.0017 | 0.9938 | 0.0051 |

### Cross-Dataset & LangGraph Coordinator Matrix
| Test Partition | N | Agent 1 ROC | Agent 2 ROC | Coordinator ROC | Coordinator Human FPR | Uncertain Rate |
|---|---:|---:|---:|---:|---:|---:|
| `dataset1_daigt_test` | 4,486 | 0.9880 | 0.8904 | **0.9836** | 0.0281 | 0.1855 |
| `dataset2_hc3_test` | 6,500 | 0.6520 | 0.9995 | **0.9960** | 0.0021 | 0.1611 |
| `combined_test` | 10,986 | 0.8347 | 0.9622 | **0.9869** | 0.0128 | 0.1710 |
