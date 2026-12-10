#!/bin/bash
# アプリ一式（shadowing フォルダと README）を shadowing.zip にまとめ直す
cd "$(dirname "$0")" && rm -f shadowing.zip && zip -qr shadowing.zip shadowing README.md && unzip -l shadowing.zip
