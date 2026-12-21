# Subscriber Data Binding

Subscriber Data Binding connects an IED to data that another IED publishes. It edits ExtRef entries for GOOSE, Sampled Values, and Reports in an IEC 61850 SCL file. It runs inside OpenSCD and CoMPAS.

## Pages

The bar at the top has three pages. The choice is remembered. The first open is Sampled Values.

| Page | What it lists |
| --- | --- |
| GOOSE | GOOSE messages |
| Sampled Values | Sampled-value messages |
| Report | Report control blocks |

## Lists

The left list shows the control blocks for the open page. Rows sit under Subscribed or Not Subscribed. Open a control to see its data points (FCDA). Search filters the list. The filter button can hide either group.

The menu on a control edits that control, and removes it. When the control has a Data Set or a communication address, the menu edits those too. Sampled Values can also edit SmvOpts.

The right list shows logical nodes for the selected data point. Subscribed lists the existing ExtRef links. Available to subscribe lists logical nodes that can take a new link. Connecting writes an ExtRef. Disconnecting removes it.

When no data point is selected, the right list says so.

## Further reading

- [Changelog](./CHANGELOG.md) records what changed compared with the upstream plugin.
- [Development](../../DEVELOPMENT.md) explains how to run and build plugins in this repository.

## Notice

This plugin is based on [oscd-editor-subscriber-databinding](https://github.com/OMICRONEnergyOSS/oscd-editor-subscriber-databinding) v0.0.5. Copyright OMICRON electronics GmbH. Report binding from that release is kept. See [NOTICE](NOTICE).
