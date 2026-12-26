# MOCHI S3 installer (`/flash`)

Customers install MOCHI S3 firmware from Chrome or Edge over USB. The browser talks straight to the board (Web Serial and `esptool-js`), so Wi-Fi passwords and Gemini keys never reach our server.

## Release a new firmware
1. In `mochi-ai-chatbot-journey/MochiS3`, raise `FW_VERSION` in `src/main.cpp`.
2. Copy `src/secrets.example.h` to `src/secrets.h` and `src/link.example.h` to `src/link.h`, **unchanged**. These files are public, so your own Wi-Fi or key must not be in them.
3. Run `pio run -e mochi_ww`.
4. Put the five files in `public/firmware/mochi-s3/<version>/`: `bootloader.bin`, `partitions.bin` and `firmware.bin` (renamed `app.bin`) from `.pio/build/mochi_ww/`, `boot_app0.bin` from the Arduino core (`tools/partitions/`), and the wake word model `srmodels.bin` (renamed `wakeword.bin`), which `tools/flash_wakeword_model.sh` packs.
5. Run `node scripts/mochi-manifest.mjs <version>` and delete the old version's folder.
6. Install it on a real MOCHI S3 before you publish.

Addresses come from `partitions_ww.csv`. Saved settings (0x9000) are not written, so an update keeps the customer's Wi-Fi and reminders. Keep `LICENSES.txt` current when a library changes.

## Wiring diagram
`node scripts/mochi-wiring.mjs` draws `public/flash/mochi-s3-wiring.svg`. When a pin changes in `MochiS3/src/pins.h`, change it there and in the table in `src/pages/FlashPage.vue`.
