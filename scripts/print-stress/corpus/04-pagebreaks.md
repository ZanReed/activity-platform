```meta
title: PS04 Page breaks next to columns, tall blocks and empty sections
course: Print stress
type: worksheet
```

# Part A: first section {pagebreak}

The first section asks for a page break; it should be ignored (nothing before it but the title).

Solve $x + 1 = 3$: {{=2}}

## Part B: a section that is only a heading {pagebreak}

## Part C: right after an empty section {pagebreak}

Part B had nothing in it. Does it cost a blank page?

![A block that nearly fills a page](https://placehold.co/600x900?text=nearly+a+page)

## Part D: after a page-filling image {pagebreak}

The image before this section nearly filled a page; this section must not leave a blank page behind it.

```columns
### Left column
Solve $2x = 8$: {{=4}}
---
### Right column
Solve $3x = 9$: {{=3}}
```

## Part E: starts with a columns row {pagebreak}

```columns
figure:
alt: Triangle ABC
point (0,0) "A"
point (4,0) "B"
point (2,3) "C"
polygon A B C
---
The triangle is {{isosceles}}.
---
Its base is {{=4}} units.
```

```columns
A columns row that ends this section.
---
It is followed by a page break.
```

## Part F: after a columns row {checkpoint, pagebreak}

Solve $5x = 25$: {{=5}}

## Part G: back to back {pagebreak}

## Part H: back to back again {pagebreak}

## Part I: and again {pagebreak}

Three empty page-break sections in a row came before this one.

```worked
title: A worked example right after a page break
Step one.
$$x = 1$$
```
