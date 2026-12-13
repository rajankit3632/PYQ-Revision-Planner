import type { StudyData } from '../types';

export function getSampleStudyData(): StudyData {
  return {
    subjectName: 'Operating Systems (CS-304)',
    syllabus: `Unit 1: Process Management & CPU Scheduling
- Process states and Process Control Block (PCB)
- Context switching and process synchronization
- CPU Scheduling algorithms (FCFS, SJF, Round Robin, Priority Scheduling)
- Multithreading models and thread libraries

Unit 2: Process Synchronization & Deadlocks
- Critical Section Problem and Peterson's solution
- Semaphores and Producer-Consumer problem
- Dining Philosophers and Readers-Writers problem
- Deadlock characterization, Banker's Algorithm, and deadlock recovery

Unit 3: Memory Management & Virtual Memory
- Contiguous memory allocation and fragmentation
- Paging and Segmentation with Translation Lookaside Buffer (TLB)
- Demand Paging and Page Fault handling
- Page Replacement Algorithms (FIFO, Optimal, LRU) and Thrashing

Unit 4: Storage & File System Management
- Disk Scheduling Algorithms (FCFS, SSTF, SCAN, C-SCAN)
- File allocation methods (Contiguous, Linked, Indexed)
- Directory structure and free space management
- RAID levels and disk reliability

Unit 5: Security & Linux Kernel Architecture
- System calls and dual-mode kernel operation
- Access control matrix and capability lists
- Protection domains and authentication basics`,
    pyqs: [
      {
        id: 'sample-pyq-2023',
        title: '2023 End-Sem Paper',
        content: `Q1 (a) Explain the five-state Process lifecycle with a neat diagram and describe the fields stored inside a Process Control Block (PCB).
Q1 (b) Consider four processes arriving at time 0 with burst times 6, 8, 7, 3. Calculate average waiting time and turnaround time using Round Robin (quantum = 3) and SJF CPU Scheduling algorithms.
Q2 (a) What is the Critical Section Problem? Write Peterson's solution and explain how it satisfies mutual exclusion, progress, and bounded waiting.
Q2 (b) Solve the Producer-Consumer problem using counting and binary Semaphores.
Q3 (a) Explain the four necessary conditions for Deadlock characterization. Apply Banker's Algorithm to check whether the given system state is safe and compute the safe sequence.
Q4 (a) Differentiate between Paging and Segmentation. Explain how a Translation Lookaside Buffer (TLB) reduces effective memory access time.
Q4 (b) For the reference string 7, 0, 1, 2, 0, 3, 0, 4, 2, 3, calculate total page faults using FIFO, Optimal, and LRU Page Replacement Algorithms with 3 frames.
Q5 (a) A disk queue has requests for cylinders 98, 183, 37, 122, 14, 124, 65, 67 with head at 53. Compute total head movement for SSTF, SCAN, and C-SCAN Disk Scheduling Algorithms.
Q5 (b) Compare Contiguous, Linked, and Indexed file allocation methods with advantages and drawbacks.`,
      },
      {
        id: 'sample-pyq-2024',
        title: '2024 End-Sem Paper',
        content: `Q1 (a) Compare preemptive SJF, Priority Scheduling, and Round Robin CPU Scheduling algorithms. Compute Gantt charts and average turnaround time for the provided job table.
Q1 (b) What is Context switching? Explain its overhead during frequent process transitions.
Q2 (a) Define Semaphores and distinguish between busy-waiting spinlocks and blocking semaphores. Demonstrate the Producer-Consumer synchronization solution.
Q2 (b) Explain Dining Philosophers problem and show how deadlock can occur if semaphore order is not controlled.
Q3 (a) Given Allocation, Max, and Available matrices, execute Banker's Algorithm for deadlock avoidance. Determine if a new resource request from P1 can be granted immediately.
Q3 (b) Explain Demand Paging and step-by-step Page Fault handling in modern operating systems.
Q4 (a) Using 4 memory frames, trace LRU and Optimal Page Replacement Algorithms on the reference string 1, 2, 3, 4, 2, 1, 5, 6, 2, 1, 2, 3, 7, 6. Explain Belady's anomaly in FIFO and what causes Thrashing.
Q4 (b) Draw the hardware architecture for Paging with TLB and calculate effective access time with a 90% TLB hit ratio.
Q5 (a) Calculate total seek time using FCFS, SSTF, and SCAN Disk Scheduling Algorithms for track requests 82, 170, 43, 140, 24, 16, 190.
Q5 (b) Explain System calls and dual-mode kernel operation (user mode vs kernel mode).`,
      },
      {
        id: 'sample-pyq-2025',
        title: '2025 Mid-Sem & Model Paper',
        content: `Q1 (a) Draw the Process states transition diagram and explain how the Process Control Block (PCB) enables context switching.
Q1 (b) Solve a numerical problem on Round Robin and Priority Scheduling CPU Scheduling algorithms and compare response time vs throughput.
Q2 (a) Write a complete semaphore-based solution to the Readers-Writers and Producer-Consumer problems using Semaphores.
Q2 (b) State the four necessary conditions for Deadlock. Use Banker's Algorithm to find the Need matrix and verify if the system is in a safe state.
Q3 (a) Explain Paging and Segmentation. Why is a Translation Lookaside Buffer (TLB) essential for virtual memory performance?
Q3 (b) Compare FIFO, LRU, and Optimal Page Replacement Algorithms on a 3-frame reference string and explain Thrashing prevention using working-set model.
Q4 (a) Explain Demand Paging and how Page Fault handling interacts with secondary storage.
Q4 (b) Compare SSTF, SCAN, and C-SCAN Disk Scheduling Algorithms with a worked track-movement example.
Q5 (a) Compare Linked and Indexed file allocation methods and briefly explain RAID levels 0, 1, and 5.`,
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}
