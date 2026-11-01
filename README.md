# 🤖 CopyCrafter - AI-Powered E-Commerce Copywriting & Discord Bot

> **Live Website:** [copycraft.pitonsuzlar.online](https://copycraft.pitonsuzlar.online/)

CopyCrafter is an advanced AI-powered platform designed for e-commerce sellers, brands, and digital marketers to instantly generate high-converting product descriptions, marketing copy, and store content. This repository powers the **Discord Bot** infrastructure of the platform, handling user quotas, premium subscriptions, and community voting rewards.

---

## 🚀 Key Features

* **AI E-Commerce Integration:** Backs up the core platform where users streamline their e-commerce copywriting and product description workflows.
* **Smart Quota & Limit Management:** Tracks daily command limits for users seamlessly to prevent system abuse.
* **Top.gg Vote Verification:** Automatically verifies via API whether community members have voted for the bot on Top.gg, granting them bonus daily uses.
* **Flexible Premium Tiers:** Integrates with a local `premium.json` syncing system to manage Light, Pro, and Enterprise subscription tiers with custom daily limits.
* **Secure Architecture:** Sensitive tokens, client IDs, and file paths are safely handled via `.env` configurations, keeping credentials completely out of version control.

---

## 🛠️ Tech Stack

* **Node.js** - JavaScript Runtime Environment
* **Discord.js** - Official Discord Bot API Library
* **Fetch API** - Asynchronous HTTP Requests for external API integrations (Top.gg)

---

## ⚙️ Installation & Setup

To set up and run this bot locally on your machine, follow these steps:

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/AhmetArda641/CopyCrafterBot.git](https://github.com/AhmetArda641/CopyCrafterBot.git)
   cd CopyCrafterBot
