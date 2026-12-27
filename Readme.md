# CoMPAS OpenSCD plugins

[CoMPAS](https://lfenergy.org/projects/compas/) is the LF Energy project for configuration of protection, automation, and control systems. Its editor is OpenSCD. Plugins extend that editor. CoMPAS loads each plugin as one `index.js` from a URL.

This repository holds those plugins.

## Plugins

| Plugin | Changelog | Snapshot | Latest Release | Description |
| --- | --- | --- | --- | --- |
| [Publisher](apps/oscd-publisher/README.md) | [Changelog](apps/oscd-publisher/CHANGELOG.md) | [index.js](https://com-pas.github.io/oscd-plugins/compas/plugins/oscd-publisher/snapshot/index.js) | [1.0.1](https://com-pas.github.io/oscd-plugins/compas/plugins/oscd-publisher/1.0.1/index.js) | Publisher edits Data Sets, Reports, GOOSE, and Sampled Values in an SCL file. |
| [Subscriber Data Binding](apps/oscd-subscriber-databinding/README.md) | [Changelog](apps/oscd-subscriber-databinding/CHANGELOG.md) | [index.js](https://com-pas.github.io/oscd-plugins/compas/plugins/oscd-subscriber-databinding/snapshot/index.js) | [1.0.0](https://com-pas.github.io/oscd-plugins/compas/plugins/oscd-subscriber-databinding/1.0.0/index.js) | Subscriber Data Binding edits ExtRef entries for GOOSE, Sampled Values, and Reports in an SCL file. |
| [Material Symbols](apps/demo-material-symbols/README.md) | [Changelog](apps/demo-material-symbols/CHANGELOG.md) | [index.js](https://com-pas.github.io/oscd-plugins/compas/plugins/demo-material-symbols/snapshot/index.js) | — | Material Symbols turns a Material Symbols name into a data URL an OpenSCD plugin can use as its icon. |

## Further reading

- [Development](DEVELOPMENT.md) is for people who build or change a plugin.
- [CoMPAS](https://lfenergy.org/projects/compas/) is the LF Energy project that loads these plugins into its OpenSCD editor.
- [Demo OpenSCD](https://openscd.github.io/) is a public OpenSCD where you can open an SCL file and try a plugin.
