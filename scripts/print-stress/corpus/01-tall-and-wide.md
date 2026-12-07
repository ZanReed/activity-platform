```meta
title: PS01 Tall and wide content
course: Print stress
type: worksheet
```

# Tall and wide content

An image taller than a page follows. It should scale down to fit, never be cut.

![A very tall image, 400 by 1400](https://placehold.co/400x1400?text=tall+400x1400)

How many sides does a hexagon have? {{=6}}

An image just under one page tall, placed after a question so it cannot fit in the room left on this page.

![An almost-page-tall image, 600 by 880](https://placehold.co/600x880?text=almost+a+page)

An image much wider than the page.

![A very wide image, 1600 by 300](https://placehold.co/1600x300?text=wide+1600x300)

```figure
alt: A very tall thin right triangle, 1 unit wide and 14 units tall
point (0,0) "A"
point (1,0) "B"
point (1,14) "C"
polygon A B C
side AB "1 cm"
side BC "14 cm"
angle ABC right
```

The triangle above has area {{=7 unit: cm²}}.

```figure
alt: A very wide flat rectangle, 30 units wide and 1 unit tall
point (0,0) "P"
point (30,0) "Q"
point (30,1) "R"
point (0,1) "S"
polygon P Q R S
side PQ "30 m"
side QR "1 m"
```

The perimeter of PQRS is {{=62 unit: m}}.

A table with forty rows (taller than a page).

| n | n squared | n cubed |
|---:|---:|---:|
| 1 | 1 | 1 |
| 2 | 4 | 8 |
| 3 | 9 | 27 |
| 4 | 16 | 64 |
| 5 | 25 | 125 |
| 6 | 36 | 216 |
| 7 | 49 | 343 |
| 8 | 64 | 512 |
| 9 | 81 | 729 |
| 10 | 100 | 1000 |
| 11 | 121 | 1331 |
| 12 | 144 | 1728 |
| 13 | 169 | 2197 |
| 14 | 196 | 2744 |
| 15 | 225 | 3375 |
| 16 | 256 | 4096 |
| 17 | 289 | 4913 |
| 18 | 324 | 5832 |
| 19 | 361 | 6859 |
| 20 | 400 | 8000 |
| 21 | 441 | 9261 |
| 22 | 484 | 10648 |
| 23 | 529 | 12167 |
| 24 | 576 | 13824 |
| 25 | 625 | 15625 |
| 26 | 676 | 17576 |
| 27 | 729 | 19683 |
| 28 | 784 | 21952 |
| 29 | 841 | 24389 |
| 30 | 900 | 27000 |
| 31 | 961 | 29791 |
| 32 | 1024 | 32768 |
| 33 | 1089 | 35937 |
| 34 | 1156 | 39304 |
| 35 | 1225 | 42875 |
| 36 | 1296 | 46656 |
| 37 | 1369 | 50653 |
| 38 | 1444 | 54872 |
| 39 | {{=1521}} | 59319 |
| 40 | 1600 | {{=64000}} |

A table with twelve columns (wider than a page).

| x | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1000x | 1000 | 2000 | 3000 | 4000 | 5000 | 6000 | 7000 | 8000 | 9000 | 10000 | {{=11000}} |
| x² + 1000 | 1001 | 1004 | 1009 | 1016 | 1025 | 1036 | 1049 | 1064 | 1081 | 1100 | {{=1121}} |

```chart
type: bar
title: Rainfall on each of twelve days, with long category labels
xlabel: Day of the month
ylabel: Rainfall (mm)
categories: Monday 1st March, Tuesday 2nd March, Wednesday 3rd March, Thursday 4th March, Friday 5th March, Saturday 6th March, Sunday 7th March, Monday 8th March, Tuesday 9th March, Wednesday 10 March, Thursday 11 March, Friday 12th March
series: 3, 0, 12, 5, 8, 0, 0, 22, 14, 3, 1, 30
```

The wettest day had {{=30}} mm of rain.

```graph
axes: -20..20, -20..20
prompt: Graph $y = \frac{1}{2}x - 7$ on this large grid.
answer: y = 0.5x - 7
```

```dataplot
prompt: Make a dot plot of these 30 scores.
data: 41, 42, 42, 43, 44, 44, 44, 45, 46, 47, 48, 48, 49, 50, 51, 52, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65
axis: 40..66 step 1
answer: dotplot
```

```numberline
prompt: Graph $-95 \le x < 95$.
answer: -95 <= x < 95
axis: -100..100 step 5
```
