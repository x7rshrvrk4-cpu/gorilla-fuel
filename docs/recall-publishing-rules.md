# Recall content: what we can publish, and how

Written 2026-12-24 from the sources' own pages. This is an operating checklist, not legal advice. Have a Canadian
lawyer look at it once before any paid or promoted post that names a brand.

## Where the data comes from, and the licence (verified at the source)
- **Canada:** Government of Canada Recalls and Safety Alerts, CFIA food notices. Dataset page on open.canada.ca names
  the **Open Government Licence - Canada**. It allows commercial use and adaptation. Required line:
  *"Contains information licensed under the Open Government Licence – Canada."* It excludes trade-marks and logos of
  third parties and the Government's own names/logos, forbids suggesting official status or endorsement, and the
  information is provided "as is" (the Government is not liable for errors).
- **US:** openFDA is public domain (CC0 1.0). Do not imply FDA endorsement.
- The open data file has no barcode. The UPC and lot/best-before codes are on each notice page, so
  `scripts/refresh-recalls-ca.mjs` reads them into `app/lib/data/recallsCA.json`. Re-run it before writing
  anything, and at least weekly.

## Why we match on barcode only
Name matching against our own product cache gave 21 hits. Only 14 carried the barcode printed in the notice. The other
7 were a different size or flavour (e.g. Golden Island jerky, three Green Giant corn products, Hershey's Kisses
Milk Chocolate). Saying a different product is recalled is the exact error that creates legal exposure.

## Rules for any post, page or reel
1. **Cite the notice.** Every claim links to the official notice page. Use the agency's own title and date.
2. **Say what the notice says, nothing more.** "Green Giant Cream Style Corn 398 ml was recalled due to pieces of plastic
   (CFIA notice, published 2026-12-02)". No "dangerous", "unsafe", "toxic", "avoid", "worst". No guesses at cause.
3. **Recalls are lot-specific.** Always say only the listed codes are covered and tell readers to compare the code on
   their package. Never write "X is recalled" about a brand or a product line in general.
4. **Name only exact matches.** Name a product only if its barcode is in the notice. Never name a whole brand as a
   "recall brand".
5. **Date it.** State the notice date and "as of" date. Do not present notices older than 24 months as current.
6. **No rankings of brands by recall count.** Counts track company size and reporting, and mislead.
7. **No link to Gorilla scores.** A recall does not change a score and a post must not say a low-scoring product "was
   recalled" or the reverse.
8. **No lawsuits or allegations.** Agency notices only.
9. **Attribution and no endorsement.** Include the Open Government Licence line. Do not use government logos or wording
   that implies the CFIA or Health Canada endorses us.
10. **Name brands only after checking the notice** (same rule as our label-check rule). Re-open the notice URL on the day of posting.
11. **Corrections.** If a notice is updated or withdrawn, fix or remove the post the same day.

## Notices that match a product in our database (barcode in the notice), checked 2026-12-24
| Product (as in notice) | Barcode | Notice published | Class | Reason (agency wording) |
|---|---|---|---|---|
| Ashoka Masala Paneer Kathi Roll 200 g | 8901552017909 | 2026-10-07 | 2 | undeclared sesame |
| Beretta Chicken Pot Pie 908 g | 0833307004002 | 2025-09-24 | 1 | undeclared egg |
| Century Flaked Light Tuna Hot & Spicy 180 g | 0774310184605 | 2025-01-24 | 1 | undeclared wheat |
| Discovery Kitchens Beef Cabbage Rolls 1.81 kg | 0779931400028 | 2026-03-02 | 3 | pieces of flexible plastic |
| Gino Bambino Gluten-Free Pizza Starter Kit 700 g | 0059949052304 | 2026-04-22 | 3 | mould |
| Green Giant Cream Style Corn 398 ml | 0190569102601 | 2026-12-02 | 2 | pieces of plastic |
| Heavenly Spices Garlic Powder 70 g | 0667888506347 | 2026-07-15 | 2 | Bacillus cereus |
| Jane's Restaurant Style Spicy Crispy Tenders 710 g | 0069299114751 | 2025-12-05 | 2 | undeclared mustard |
| Left Coast Organics Organic Chia Seeds 900 g | 0625691210349 | 2026-01-20 | 2 | possible Salmonella |
| Mount Kumgang Enoki Mushroom 200 g | 6289427793434 | 2025-11-07 | 2 | possible Listeria monocytogenes |
| Nora's Mint Chip Non-Dairy Frozen Dessert 500 mL | 0627843814245 | 2026-10-08 | 1 | undeclared peanut |
| Paneriso Banana Chocolate Chip Muffins 372 g | 0055685220021 | 2025-05-12 | 2 | pieces of metal |
| Westside Sauce Peanut Thai 237 ml | 0627987677805 | 2026-07-23 | 3 | spoilage |
| ZoRaw 72% Cacao No Sugar Added Dark Chocolate 52 g | 0628678987036 | 2026-05-05 | 2 | improperly declared milk |

Allergen recalls (undeclared milk, egg, peanut, sesame, wheat) are label errors on specific lots and are the safest
kind to explain. A recall of a spoilage or mould lot is routine and says little about a brand: do not frame it as a
brand problem.
