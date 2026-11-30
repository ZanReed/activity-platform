%%% mc-every-key
```mc
Prompt: Which is **prime**? $x$ and {{4}}
(x) 7
( ) 8
[x] 11
( ) graph: line y = 2x + 1
( ) ![a nine](https://example.com/9.png) nine :: Nine is 3 x 3.
solution: 7 and 11.
hint: Divide by small numbers.
options: keep-order
```
%%% mc-bad-choice-graph
```mc
prompt: Which graph?
(x) graph: line y = x
( ) graph: squiggle
```
%%% mc-unknown-option-and-empty
```mc
prompt: Pick
(x) a
( ) b
options: shuffle-everything
hint:
```
%%% mc-no-correct
```mc
prompt: None right
( ) a
( ) b
```
%%% mc-empty
```mc
```
%%% match-every-key
```match
prompt: Match each
apple = fruit
carrot -> vegetable
= distractor one
-> distractor two
graph: line y = 2x -> slope 2
solution: Fruit has seeds.
hint: Think seeds.
```
%%% match-malformed
```match
prompt: nothing to pair
just a line
```
%%% correspond-every-key
```correspond
prompt: Match the forms
columns: Description | Rate
y = 2x | rises | doubles
y = -x + 4 | falls | drops by 1
graph: line y = 3 | flat | no change
solution: Read the slope.
```
%%% correspond-ragged
```correspond
columns: A | B
one | two | three
four
```
%%% order-every-key
```order
prompt: Smallest first
1. 0.2
2) 0.25
- 0.3
solution: Compare tenths.
hint: Line up the decimals.
```
%%% order-one-item
```order
only one
```
%%% objectives-title
```objectives
title: By the end
- Solve two-step equations
* Check by substituting
1. Explain each step
```
%%% explain-starter
```explain
Why did that step work?
starter: Because...
```
%%% worked-and-faded
```worked
title: Example 1
Subtract 3 from both sides.
$$x = 4$$
```

```faded
title: Your turn
x + 3 = 7
x = {{4}}
```
%%% callout-variants
```callout
variant: info
Plain note.
```

```callout
variant: Warning
Careful.
```

```callout
variant: nonsense
Unknown variant.
```

```callout
```
%%% table-headers
```table
header: row
| x | 1 | 2 |
| y | 5 | {{8}} |
```

```table
header: both
| | a | b |
|---|:-:|--:|
| r | 1 | 2 |
```

```table
header: sideways
| a | b |
```

```table
```

| bare | table |
|:--|--:|
| {{1}} | 2 |
%%% columns-options
```columns
options: ruled
left with {{3}}
---
figure: Right figure
alt: A segment AB
point (0,0) "A"
point (1,0) "B"
---
third
```

```columns
options: unruled
only one column
```
%%% free-response-keys
```shortanswer
starter: I think
prompt: Explain why.
It continues here.
answer: 2m + 2n = 2(m + n)
so even.
solution: Factor the 2.
rubric: Names the factor | 2
rubric: broken rubric line
```

```essay
prompt: Argue it.
words: 150-300
rubric: Claim | 3
answer: A model essay.
```

```essay
prompt: Bad words
words: 300-150
```

```photo
prompt: Show working.
photos: 3
answer: x = 5
```

```photo
prompt: Too many
photos: 9
```

```shortanswer
```
%%% dataplot-keys
```dataplot
prompt: Make a dot plot
data: 3, 5, 5 6 8
data: 9
axis: 0..20 step 5
answer: dot plot
solution: Five dots.
```

```dataplot
data: 1, 2, 3, 4, 50
answer: boxplot tolerance 1
```

```dataplot
data: 1, 2, 3
show: histogram
axis: 0..10 step 2
```

```dataplot
data: 1, 2
answer: pie
```
%%% numberline-keys
```numberline
prompt: Plot them
answer: -3, 4
axis: -10..10 step 2
solution: Two points.
```

```numberline
answer: -2 <= x < 5
```

```numberline
answer: x > 30
axis: 0..10
```

```numberline
prompt: no answer
```
%%% graph-keys
```graph
axes: -5..5, -5..5
prompt: Graph it with $m$
answer: y = 2x + 1
mistake: y = x + 2 :: Slope is 2.
options: allow-no-solution, no-builtin-feedback
alt: A rising line
```

```graph
answer: y > 2x + 1
options: no-solution-correct
```

```graph
start: y = x^2
answer: y = (x - 1)^2 + 2
options: type-equation
```

```graph
show: line y = 3
show: point (1, 2)
```

```graph
answer: ray (1, 2) through (3, 4) open
```

```graph
answer: vector 3, 2
```

```graph
answer: none
```

```graph
axes: 5..-5, 1..1
answer: y = x
```

```graph
answer: this is not maths
```

```graph
answer: y = x
mistake: broken mistake
```
%%% reference-panel
```reference
title: Formulas
Slope-intercept form: $y = mx + b$
axes: -5..5, -5..5
graph: line y = 2x + 1
graph: nonsense here
```
%%% teacher-guide
## Body {checkpoint}

Body text {{1}}.

```teacher-guide
## Watch for
- Dividing the wrong way round.

| a | table |
|---|---|
| dropped | here |
```

```teacher-guide
## Second guide ignored
```
%%% definitions
The [[Slope]] and the [[Missing term]] and [[Rate :: inline def]].

```definitions
term: Slope
Steepness.
$$m = \frac{y_2 - y_1}{x_2 - x_1}$$
---
term: Intercept
Where it crosses.
---
no term line here
```
%%% meta-every-key
```meta
title: Factoring
course: Algebra I
unit: Quadratics
key: alg.factoring-1
skill: alg.factor
minutes: 45
chain_role: part
dol_skills: a.b, c.d, e.f
dol_rubric_levels: 4
supporting_skills: g.h
skills: a.b, c.d
tags: factoring, vertex form
submission: locked
revision: allowed
grading: auto
type: exit_ticket
feedback: on_check
calculator: graphing
work: 3 lines
role: lesson
x_review_skills: a.b
x_review_skills: c.d
Nonsense line
empty:
bogus: value
```
%%% meta-aliases-and-bad-values
```meta
SubmissionMode: open
ActivityType: worksheet
AnswerFeedback: immediate
WorkSpace: 12rem
minutes: 500
role: villain
calculator: abacus
chain_role: consolidation
```
%%% seed
```seed
a: int 2..9
p: list 1.50, 1.75, 2.25
scores: sample 8 of 55..99
bad name: int 1..2
b: int 9..2
c: list x, y
d: sample 50 of 1..3
a: int 1..3
```

Price is {p} and {{={a}*2}}.

```dataplot
data: {scores}
answer: dotplot
```
%%% unknown-fences-and-other-blocks
```python
print("hi")
```

```
plain code
```

    indented code

> a quote with {{2}}

<div>html</div>

---

![alt](https://example.com/a.png)

1. one {{1}}
2. two

- bullet
- bullet {{=2}}

### Heading {checkpoint dol}
%%% options-on-optionless-fences
```match
a = 1
b = 2
options:
```

```match
a = 1
b = 2
options: shuffle
```

```order
first
second
options:
```

```order
first
second
options: Reverse
```

```correspond
columns: B | C
x | y | v
z | w | u
options:
```

```correspond
columns: B | C
x | y | v
z | w | u
options: nope
```

```dataplot
data: 1, 2, 3
answer: dotplot
options:
```

```dataplot
data: 1, 2, 3
answer: dotplot
options: nope
```

```numberline
answer: 3
options:
```

```numberline
answer: 3
options: nope
```
%%% option-and-mark-case
```mc
prompt: Pick
[X] a
[x] b
( ) c
options: Keep-Order
```

```graph
answer: NONE
options: ALLOW-NO-SOLUTION, No-Builtin-Feedback
```

```columns
options: RULED
a
---
b
```
%%% correspond-pipe-lines
```correspond
columns: B | C
| a | b | c |
d | e | f
```
%%% free-response-wrong-kind-keys
```shortanswer
prompt: Short
words: 10-20
photos: 2
answer: yes
```

```photo
starter: I did
prompt: Photo it
words: 5-10
```

```essay
prompt: Essay
photos: 2
starter: Begin
```
%%% meta-more-aliases
```meta
revisionmode: allowed
gradingmode: auto
title: First
title: Second
```
%%% repeated-directives
```mc
prompt: First prompt
prompt: Second prompt
(x) a
( ) b
hint: one
hint: two
solution: s1
solution: s2
```

```graph
answer: y = x
answer: y = 2x
prompt: p1
prompt: p2
```

```dataplot
data: 1, 2
data: 3
answer: dotplot
answer: histogram
```

```callout
variant: info
variant: warning
Text.
```
%%% fence-info-variants
```mc extra words
prompt: Pick
(x) a
( ) b
```

```MC
prompt: Pick
(x) a
( ) b
```

~~~mc
prompt: Tilde fence
(x) a
( ) b
~~~

```meta trailing
title: X
```
