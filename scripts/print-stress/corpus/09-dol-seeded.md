```meta
title: PS09 Seeded questions and a DoL section
course: Print stress
type: worksheet
skill: algebra.factorise.common-factor
dol_skills: algebra.factorise.common-factor, algebra.expressions.like-terms
```

```seed
a: int 2..9
b: int 11..99
p: list 1.50, 1.75, 2.25
scores: sample 12 of 55..99
```

# Seeded practice

You buy {a} pens at ${p} each. The total is {{=a*p}} dollars.

Your scores are {scores}. Their mean is {{=mean(scores) +- 0.01}} and their range is {{=max(scores) - min(scores)}}.

$$\seed{a}x + \seed{b} = \gap{a*x + b}$$

```dataplot
prompt: Make a histogram of your scores.
data: {scores}
axis: 50..100 step 10
answer: histogram
```

| Pens | Cost |
|---|---|
| {a} | {{=a*p}} |
| 10 | {{=10*p}} |

## Check for understanding {checkpoint dol, pagebreak}

```seed
g: list 4, 6, 8, 9, 10, 12
c: int 2..7
d: int 1..7
q: = g * c
r: = g * d
h: = g / 2
where dol: gcd(c, d) == 1 and mod(g, 2) == 0
```

Factorise fully: $\seed{q}x - \seed{r}$.

$\seed{q}x - \seed{r} =$ {{=g | !h :: Not the highest.}} ( {{=c}} x - {{=d}} )

Simplify $3 + 5 - 2 =$ {{=6}}
