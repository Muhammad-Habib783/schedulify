/* Demo workload used by the "Load sample" button.
   queue is only used by the Multilevel Queue algorithms
   (1 = highest queue, 3 = lowest). */

export const SAMPLE_PROCESSES = [
    { id: "P1", arrival: 0, burst: 5, priority: 2, queue: 2 },
    { id: "P2", arrival: 1, burst: 3, priority: 1, queue: 1 },
    { id: "P3", arrival: 2, burst: 4, priority: 3, queue: 3 },
    { id: "P4", arrival: 3, burst: 2, priority: 2, queue: 1 }
];

export const DEFAULT_QUANTUM = 2;