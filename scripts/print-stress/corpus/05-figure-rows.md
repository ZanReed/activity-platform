```meta
title: PS05 Side-by-side figure rows
course: Print stress
type: worksheet
```

# Two, three and four figures in a row

```columns
figure: A
alt: Triangle with a mark A
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

---
figure: B
alt: Triangle with a mark B
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

```

```mc
prompt: Which triangle is drawn with angle x at A?
options: keep-order
(x) A
( ) B
```

```columns
figure: A
alt: Triangle with a mark A
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

---
figure: B
alt: Triangle with a mark B
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

---
figure: C
alt: Triangle with a mark C
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"
to scale
```

```columns
figure: A
alt: Triangle with a mark A
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

---
figure: B
alt: Triangle with a mark B
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

---
figure: C
alt: Triangle with a mark C
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

---
figure: D
alt: Triangle with a mark D
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

```

Which figure is different? {{D}}

Filler paragraph 1 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 2 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 3 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 4 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 5 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 6 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 7 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

## Tall figures in a row near the page bottom

```columns
figure: A
alt: A tall thin kite A
point (0,0) "P"
point (1,3) "Q"
point (0,9) "R"
point (-1,3) "S"
polygon P Q R S
ticks PQ 1
ticks PS 1
---
figure: B
alt: A tall thin kite B
point (0,0) "P"
point (1,3) "Q"
point (0,9) "R"
point (-1,3) "S"
polygon P Q R S
ticks PQ 1
ticks PS 1
---
figure: C
alt: A tall thin kite C
point (0,0) "P"
point (1,3) "Q"
point (0,9) "R"
point (-1,3) "S"
polygon P Q R S
ticks PQ 1
ticks PS 1
---
figure: D
alt: A tall thin kite D
point (0,0) "P"
point (1,3) "Q"
point (0,9) "R"
point (-1,3) "S"
polygon P Q R S
ticks PQ 1
ticks PS 1
```

Which kite is tallest? {{A}}

Filler paragraph 1 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 2 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

Filler paragraph 3 pushes the next row towards the bottom of the page so that the row has to decide whether to break, move whole, or overprint what comes after it.

```columns
figure: A
alt: A shaded triangle on a grid A
plane: on
point (1,1) "A"
point (4,1) "B"
point (1,4) "C"
region A B C
---
figure: B
alt: A shaded triangle on a grid B
plane: on
point (1,1) "A"
point (4,1) "B"
point (1,4) "C"
region A B C
---
figure: C
alt: A shaded triangle on a grid C
plane: on
point (1,1) "A"
point (4,1) "B"
point (1,4) "C"
region A B C
---
figure: D
alt: A shaded triangle on a grid D
plane: on
point (1,1) "A"
point (4,1) "B"
point (1,4) "C"
region A B C
```

```columns
figure: A
alt: A shaded triangle on a grid A
plane: on
point (1,1) "A"
point (4,1) "B"
point (1,4) "C"
region A B C
---
figure: B
alt: A shaded triangle on a grid B
plane: on
point (1,1) "A"
point (4,1) "B"
point (1,4) "C"
region A B C
---
figure: C
alt: A shaded triangle on a grid C
plane: on
point (1,1) "A"
point (4,1) "B"
point (1,4) "C"
region A B C
```

Images side by side:

```columns
![A tall picture](https://placehold.co/300x900?text=tall+image+1)
---
![A tall picture](https://placehold.co/300x900?text=tall+image+2)
---
Text beside two tall images: the area is {{=12}}.
```

```columns
![Wide](https://placehold.co/900x200?text=wide+1)
---
![Wide](https://placehold.co/900x200?text=wide+2)
---
![Wide](https://placehold.co/900x200?text=wide+3)
---
![Wide](https://placehold.co/900x200?text=wide+4)
```

```columns
figure: A
alt: Triangle with a mark A
point (0,0) "A"
point (4,0) "B"
point (1,3) "C"
polygon A B C
ticks AB 1
angle BAC "x"

---
A figure beside a long paragraph of text that keeps going so the text column is much taller than the figure column, which tests how the row aligns its columns at the top and whether anything is clipped when the row is near the bottom of the page and has to move.
Its angle x is about {{=37 +- 5}} degrees.
```
