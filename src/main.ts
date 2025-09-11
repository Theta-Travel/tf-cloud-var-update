import * as core from '@actions/core'
import axios from 'axios'

interface TfVariableAttribute {
  key: string
  value: string
  description: string
  sensitive: boolean
  category: string
  hcl: boolean
}

interface TfVariableData {
  id: string
  type: string
}

interface TfVariableRelatedLink {
  related: string
}

interface TfVariableConfigurable {
  data: TfVariableData
  links: TfVariableRelatedLink
}

interface TfVariableRelationship {
  configurable: TfVariableConfigurable
}

interface TfVariableLink {
  self: string
}

interface TfVariable {
  id: string
  type: string
  attributes: TfVariableAttribute
  relationships: TfVariableRelationship
  links: TfVariableLink
}

/**
 * The main function for the action.
 *
 * @returns Resolves when the action is complete.
 */
export async function run(): Promise<void> {
  try {
    const tfApiToken: string = core.getInput('tf_api_token', {
      required: true,
      trimWhitespace: true
    })
    const tfWorkspace: string = core.getInput('tf_workspace', {
      required: true,
      trimWhitespace: true
    })
    const tfOrga: string = core.getInput('tf_orga', {
      required: true,
      trimWhitespace: true
    })
    let tfUrl: string = core.getInput('tf_url', {
      required: false,
      trimWhitespace: true
    })
    const createVar: boolean = core.getBooleanInput('create_var', {
      required: false,
      trimWhitespace: true
    })
    const vars: string[] = core.getMultilineInput('vars', {
      required: true,
      trimWhitespace: true
    })

    if (tfUrl === '') {
      tfUrl = 'app.terraform.io'
    }

    if (createVar) {
      core.info('Creating variables')
    }

    if (vars.length === 0) {
      core.setFailed('No variables to update')
      return
    }

    const axiosOptions = {
      headers: {
        'Content-Type': 'application/vnd.api+json',
        Authorization: `Bearer ${tfApiToken}`
      }
    }
    const axiosInstance = axios.create(axiosOptions)

    const tfApiUrl: string = `https://${tfUrl}/api/v2`
    const queryParams: Record<string, string> = {
      'filter[organization][name]': tfOrga,
      'filter[workspace][name]': tfWorkspace
    }
    const response = await axiosInstance.get(`${tfApiUrl}/vars`, {
      params: queryParams
    })
    const workspaceVariables: TfVariable[] = response.data.data

    for (const varLine of vars) {
      const [varName, varValue] = varLine.split('=')
      const variable = workspaceVariables.find(
        (v: TfVariable) => v.attributes.key === varName
      )
      if (variable) {
        await axiosInstance.patch(`${tfApiUrl}/vars/${variable.id}`, {
          data: {
            id: variable.id,
            type: 'vars',
            attributes: {
              value: varValue
            }
          }
        })
        core.info(`Variable ${varName} updated`)
      } else {
        if (createVar) {
          const response = await axiosInstance.get(
            `${tfApiUrl}/organizations/${tfOrga}/workspaces/${tfWorkspace}`
          )
          const workspace = response.data.data
          if (workspace) {
            await axiosInstance.post(`${tfApiUrl}/vars`, {
              data: {
                type: 'vars',
                attributes: {
                  key: varName,
                  value: varValue,
                  description: 'created by tf-cloud-var-update GH Action',
                  category: 'terraform'
                },
                relationships: {
                  workspace: {
                    data: {
                      type: 'workspaces',
                      id: workspace.id
                    }
                  }
                }
              }
            })
          } else {
            core.setFailed(`Workspace ${tfWorkspace} not found`)
          }
          core.info(`Variable ${varName} created`)
        } else {
          core.setFailed(`Variable ${varName} not found`)
        }
      }
    }
  } catch (error) {
    // Fail the workflow run if an error occurs
    if (error instanceof Error) core.setFailed(error.message)
  }
}
