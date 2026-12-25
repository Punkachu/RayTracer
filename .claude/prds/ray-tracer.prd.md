# Ray tracer: requirements

Dec 24, 2026 · Ju

This is a portfolio piece: a browser ray tracer that a visitor can judge within a minute. Rendering is the main technical risk, while login and saved projects are routine. Rendering therefore goes first, and accounts wait until it is proven on real devices.

## Constraints that shape the scope

1. **A portfolio visitor will not sign up first.** The first scene must render without an account. Login is only for saving.
2. **Similar tools exist.** [Lighttracer](https://digitalproduction.com/2021/07/07/natives-gpu-path-tracing-im-browser.md), [Rayzee](https://cdn.jsdelivr.net/npm/rayzee@12.9.0/README.md) and [Genesis 3D](https://discourse.threejs.org/t/genesis-3d-browser-3d-suite-live-scenes-and-real-time-path-tracing/94507.md) already trace rays in a browser. The three-level comparison is what this project can show clearly.
3. **The rendering core is a library.** The project must say so openly. Its own work is the levels, materials, editor, saved projects and measured performance.
4. **“Anyone” conflicts with ray tracing.** The work runs on the visitor’s graphics chip, and some browsers and devices lack the required support.

## Problem

People reviewing a developer’s work give each project little time. A 3D project that needs an install, an account or an explanation may never be seen working. This framing is an assumption.

## Evidence

- Assumption: reviewers understand it quickly. It needs validation by watching five people try a prototype.
- Fact: browser path tracing works today. The three products above show it, though none of their pages mentions accounts or cloud-saved projects.
- Inference: saved projects could set this product apart. A missing mention does not prove that the feature is missing.

## Decisions and remaining assumptions

| # | Statement | Status |
| --- | --- | --- |
| A1 | The project is a portfolio piece | Decided by Ju, 24 December 2026 |
| A2 | “Physics” means light, textures and materials such as glass, rock and chrome; no moving-object physics | Decided by Ju, 24 December 2026 |
| A3 | Users pick from a library first; file upload comes last | Decided by Ju, 24 December 2026 |
| A4 | Realism level and object detail are separate choices | Assumption |
| A5 | Desktop first; phones can view but are not a target for editing | Assumption; the renderer’s demo runs smoothly on Ju’s laptop and phone |

## Users

- **Primary:** a recruiter, client or fellow developer who opens the link to judge the work, often for only a minute or two.
- **Not for:** professional 3D artists, animators, game developers, or teams editing one scene together.

## Hypothesis

We believe **a browser scene builder with three realism levels** will **show a reviewer working graphics and full-stack skills without any setup**. We’ll know we’re right when **four of five first-time testers can explain the difference between the levels after two minutes, without help**.

## The three levels

Each level is a render setting that applies to any scene, so users can compare the same scene side by side.

| Level | Light | Glass, rock and chrome | What the visitor notices |
| --- | --- | --- | --- |
| 1. Basic | Direct light only | Flat matte colours | Clear shapes and shadows, fastest result |
| 2. Realistic | Light bounces between objects | Rock gains texture and chrome reflects; glass is still opaque | Colour bleeding and reflections |
| 3. Physical | More bounces | Glass bends and splits light | Refraction and lens blur, slowest result |

Objects also come in three detail tiers: simple shapes, everyday models, and detailed textured models.

## Success metrics

These targets are proposals to confirm, not measured baselines.

| Metric | Target | How measured |
| --- | --- | --- |
| Visitor can explain the three levels | 4 of 5 testers within 2 minutes | Observed sessions |
| First visible image | Under 5 seconds on a mid-range laptop | Timer in the page |
| Clean level 3 image at 1280 × 720 | Under 60 seconds on the same laptop | Timer in the page |
| Saved project reopens identically | 100% of test scenes | Automated comparison of saved data |

## Scope

**MVP:** milestones 1 to 3. A visitor picks library objects, arranges them, sets materials and light, and renders at three levels without an account. Signing in lets them save and reopen projects. File upload follows as milestone 4.

**Out of scope**

- Moving-object physics: separate product, see A2.
- Animation and video export: multiplies render time by the number of frames.
- Mesh modelling: desktop tools already do it well.
- Real-time collaboration, public gallery and payments: no evidence of demand yet.
- Rendering on our own servers: turns a nearly free product into one with a cost per image.

## Delivery milestones

| # | Milestone | Outcome | Status | Plan |
| --- | --- | --- | --- | --- |
| 1 | Rendering proven | A visitor opens a link and sees one fixed scene at all three levels on their own device | done: Ju judged the speed fast enough on 24 December 2026 | `.claude/plans/ray-tracer.plan.md` |
| 2 | Scene builder | A visitor builds a scene from library objects, and it survives a page refresh | in-progress | `.claude/plans/scene-builder.plan.md` |
| 3 | Accounts and projects | A user signs in and reopens projects from any computer | pending | — |
| 4 | Own files | A user uploads a 3D file and places it in a scene | pending, confirmed as the last step | — |

Milestone 1 is a gate. If it misses its targets, the levels or supported devices change before any editor work starts.

## Open questions

- [ ] Which other computers and phones must it work on, beyond Ju’s own?
- [ ] Where will the public site be hosted?

## Risks

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Level 3 is too slow on ordinary laptops | Medium | High | Measure it in milestone 1, before building an editor |
| A visitor’s browser cannot run the ray tracer | High for some Linux and Android devices | High | Explain why, and show a simpler preview |
| Work drifts to login and database because it is familiar | Medium | High | Milestone 3 cannot start before milestones 1 and 2 are complete |
| Library models have unclear licences | Medium | Medium | Record source and licence for every model |
| Uploads bring huge, broken or illegal files | High if uploads ship | High | Keep them out of the MVP; set limits and a removal process first |

*Status: requirements updated with Ju’s answers on 24 December 2026. Milestone 1 is done and milestone 2 is in progress.*
