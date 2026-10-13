/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Primary Action - What Enter does on an icon. */
  "defaultAction": "copy-svg" | "paste-svg" | "copy-jsx" | "copy-name"
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `search-icons` command */
  export type SearchIcons = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `search-icons` command */
  export type SearchIcons = {}
}

