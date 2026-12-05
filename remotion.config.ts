import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// Pakai separuh core CPU supaya PC tetap bisa dipakai saat render.
Config.setConcurrency("50%");
