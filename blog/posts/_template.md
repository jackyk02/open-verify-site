This is the template for a post hosted on the OpenVerify blog. It is listed in
`posts.json` as a draft, so it does not appear on the blog page; open it at
`post.html?p=_template` to see how a post renders.

To publish a post, copy this file to `posts/<slug>.md`, write the post, and add
an entry for it at the top of `posts.json`. The title, date, author and summary
come from that entry, so start the Markdown with the first paragraph, not with
a title.

## Sections

Use `##` for sections and `###` for subsections. Paragraphs are plain text;
*emphasis*, **strong emphasis**, `inline code` and [links](https://arxiv.org/abs/2607.05391)
work as usual.

- Lists work too.
- Keep one idea per item.

> Use a block quote for a quotation or a key takeaway.

## Code

Fence code with three backticks and name the language to get colouring:

```python
import llm_verifier

result = llm_verifier.select(problem, candidates,
                             criteria={"Correctness": "Does it solve the task?"})
print(result.index, result.scores)
```

## Tables and figures

| Benchmark | Pass@1 | Selected |
|---|---|---|
| Terminal-Bench 2.1 | 62.7% | 71.9% |
| DeepSWE | 24.6% | 34.5% |

Put a post's images in `posts/<slug>/` and reference them from the blog folder:

```markdown
![What the figure shows](posts/<slug>/figure.png)
```
