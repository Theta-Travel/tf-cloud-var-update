# Terraform Cloud Var Update Action

Updates or creates variables in any of your terraform workspaces

## Usage

You can choose not to create variables if they do not exist

### Inputs

- `tf_api_token` - your terraform token **(Required)**
- `tf_orga` - your organization name **(Required)**
- `tf_workspace` - your workspace name **(Required)**
- `tf_url` - the url of your terraform remote instance. Default
  `app.terraform.io`
- `create_var` - creates a var if it does not exist. Default: false
- `vars` - multiline input with your vars _no spaces_ in the form of
  varname=varvalue **(Required)**

```yaml
name: Save vars to terraform cloud
uses: theta-travel/tf-cloud-var-update@v1.1.0
with:
  tf_api_token: ${{ secrets.TF_API_TOKEN }}
  tf_orga: 'MyGreatOrga'
  create_var: true
  tf_workspace: 'MyAmazingWorkspace'
  vars: |
    var_1=var_value
    var_2=var_value
```

The var names must match the var names on the TF cloud
