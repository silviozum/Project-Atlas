# Skills

`map-feature` tells an agent how to investigate a feature and publish its design.

To use it in Claude Code from any repository, run this once in the Project Atlas folder:

```bash
mkdir -p ~/.claude/skills
ln -s "$PWD/skills/map-feature" ~/.claude/skills/map-feature
```

Keep it as a symlink: the skill uses it to find this folder. Then open Claude Code in the repository
you want to map and ask: "map the ranking feature".
