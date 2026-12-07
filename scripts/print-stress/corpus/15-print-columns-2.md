```meta
title: PS15 Dormant two-column print setting with page breaks and figures
course: Print stress
type: worksheet
```

# Part A

Solve $x + 1 = 3$: {{=2}}

```figure
alt: Triangle ABC
caption: Fig 1
point (0,0) "A"
point (8,0) "B"
point (2,5) "C"
polygon A B C
```

```graph
axes: -5..5, -5..5
prompt: Graph $y = x$.
answer: y = x
```

## Part B {pagebreak}

This part asked for a new page.

```columns
Left
---
Right {{=1}}
```

```essay
prompt: Write about it.
```

## Part C {pagebreak}

Another page break.

| a | b |
|---|---|
| 1 | {{=2}} |
