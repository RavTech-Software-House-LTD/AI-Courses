# The Ultimate Guide to Building 10x Faster with Claude Code
**Author:** Austin Marchese  
**Source:** [YouTube Video](https://www.youtube.com/watch?v=TP73qyFWDcY)

---

## Overview
This comprehensive document combines all the core concepts, methodologies, and exact prompts (both spoken and shown visually) from the video. It serves as a master reference for using **Claude Code** to accelerate development through parallel execution, meticulous planning, rigorous verification, and smart automation.

Instead of relying on smarter models or more plugins, the true unlock lies in **six power phrases**.

---

## Power Phrase 1: `Launch sub agents`

### Knowledge & Steps
Most developers run Claude sequentially (a "single-lane highway"), waiting for an output before giving the next task. Sub agents allow you to run parallel Claude sessions (a "five-lane highway"), each with its own context window, prompt, and permissions.

**When to use sub agents:**
1. **Multiple Perspectives:** Run agents in parallel on the same code or document to get diverse opinions without the model anchoring on its previous responses.
2. **Opening New Possibilities:** Complete massive tasks that would normally require too much back-and-forth.
3. **Working Quicker:** Handle independent tasks simultaneously.

### The Prompts
**Basic Spoken Prompt:**
> *"Launch 5 sub agents to handle this."*

**Visual Prompt (Non-Technical Output):**
> *"Here is a social media post. Analyze our Brand Guidelines, Viral Rubric, and Creator Writing Style to help improve this post. Launch a Subagent for each analysis."*

**Visual Prompt (Technical Output):**
> *"Review my code, launch a subagent to do a security audit, review code maintainability and a styling audit."*

---

## Power Phrase 2: `Write me an implementation spec`

### Knowledge & Steps
Claude operates on assumptions. Without a proper spec, Claude is statistically likely to guess wrong due to the thousands of possible implementation combinations. A detailed specification forces the AI to commit to a single, definitive path before it starts coding.

**Key Insight:** While Claude's "Plan Mode" (Shift+Tab) helps create a spec, it doesn't replace the need for a comprehensive, dedicated document.

### The Prompts
**Visual Prompt (Basic Spec):**
> *"Write me an implementation spec to build a Daily Overview automation"*

**Visual Prompt (Robust Spec - Highly Recommended):**
> *"Before you build anything, write me a spec for this project. 
> What does it do? Who is it for? Who is it NOT for? 
> What does success look like? What's out of scope? 
> Then walk me through each step of how you'd build this, and for each step show me the key decisions you'd make and what you'd default to. Don't build anything yet."*

---

## Power Phrase 3: `Interview me`

### Knowledge & Steps
Often, you know the high-level goal but lack the exact technical details to write a perfect implementation spec. Instead of guessing, invert the dynamic: have Claude ask *you* the questions. 

**Pro-Tip:** Don't rush through the interview with simple "yes" or "no" answers. If you don't know the answer to a technical question, tell Claude to *"Use your best judgment"* so it can proceed while mapping out the architecture.

### The Prompt
**Visual Prompt (The Complete Interview Framework):**
> *"Before we start building, interview me about what we're trying to build. 
> Work with me to identify the core problem we're solving, who it is and isn't for. 
> As part of the interview, let's work through any key decisions together to help inform the implementation strategy. 
> Then summarize it back to me as an implementation spec before we write any code."*

---

## Power Phrase 4: `Verify before you build`

### Knowledge & Steps
AI hallucinates. Giving Claude a feedback loop and the tools to actively see the output of its own work can 2x–3x the quality of the final result.

**The 3-Layer Verification Approach:**
1. **Update `claude.md`:** Inject a core instruction so Claude inherently biases towards verifying work.
2. **Enable Necessary Tools:** Give Claude tools to verify its output (e.g., Hostinger MCP, external scripts).
3. **Define Human Validation Zones:** Identify high-risk areas (High Cost of Error, like payments) requiring human sign-off, vs. low-risk areas (UI tweaks) where AI can build fast and break things.

### The Prompts
**Visual Prompt (Update `claude.md` for Verification & Hot Zones):**
> *"Enhance my Claude.md to include:
> Before you start any work, state how you would verify it.
> After you finish, run the verification and report results.
> Before changing any code in [HOT ZONE, i.e. payment] ask me first and explain the blast radius."*

**Spoken Tool Enablement Prompt:**
> *"Based on what I'm building, what are some tools or MCPs that could help you verify the execution?"*

---

## Power Phrase 5: `Based on this conversation build me a skill`

### Knowledge & Steps
A "skill" is a saved folder with instructions that the AI can call automatically for repeatable tasks. Don't design skills abstractly. Do the work manually once, validate it, and have Claude package it. 

**Enhancing with "Gotchas":**
As you encounter edge cases or stylistic quirks, feed them back into the skill as "gotchas" so the AI never repeats the same mistake.

### The Prompts
**Spoken Creation Prompt:**
> *"Based on this conversation, build me a skill."*

**Visual Prompt (Gotcha Enhancement):**
> *"Based on this conversation enhance any skill I use to include a gotcha section. So we don't make this mistake again."*

---

## Power Phrase 6: `Automate this`

### Knowledge & Steps
This is the most powerful but dangerous phrase. Heavy automation adds operational debt because AI outputs are rarely perfect. You must distinguish between **Automation** (AI does it entirely) and **Augmentation** (AI streamlines the process but keeps the human in the loop).

**Framework for Decision Making:**
1. **The Taste Test:** Does the task require "taste" to judge if the output is good or bad? 
   - *Yes* -> Augment.
   - *No (Strictly Quantifiable)* -> Automate.
2. **The 80/20 Output Analysis:** If the output was only 80% as good, would you still be okay with it?
   - *Yes* -> Automate.
   - *No (Quality is paramount)* -> Augment.

### The Prompt
*(Use with extreme caution, only after passing the Taste Test and 80/20 Analysis)*
> *"Automate this process using hooks/loops."*
