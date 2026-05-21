// AI Tool definitions matching the PRD spec
export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: {
    type: string;
    properties: Record<string, { type: string; description?: string; default?: unknown }>;
    required?: string[];
    additionalProperties?: Record<string, unknown>;
  };
}

export const TOOLS: ToolDefinition[] = [
  {
    name: 'run_terminal_command',
    description:
      'Execute a shell command in a terminal pane. Use this for running npm scripts, git commands, compilers, etc.',
    input_schema: {
      type: 'object',
      properties: {
        terminal_id: {
          type: 'string',
          description: "ID of terminal pane, or 'new' to create one",
        },
        command: {
          type: 'string',
          description: 'Shell command to execute',
        },
        wait_for_output: {
          type: 'boolean',
          description: 'Wait for command to finish and return output',
          default: true,
        },
      },
      required: ['command'],
    },
  },
  {
    name: 'read_file',
    description: 'Read the contents of a file',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path to the file' },
      },
      required: ['path'],
    },
  },
  {
    name: 'write_file',
    description: 'Write or overwrite a file with new content',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path to the file' },
        content: { type: 'string', description: 'File content' },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'list_directory',
    description: 'List files and folders in a directory',
    input_schema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Path to the directory' },
      },
      required: ['path'],
    },
  },
  {
    name: 'search_files',
    description: 'Search for text in files using a pattern',
    input_schema: {
      type: 'object',
      properties: {
        directory: { type: 'string', description: 'Directory to search in' },
        pattern: { type: 'string', description: 'Text pattern to search for' },
      },
      required: ['directory', 'pattern'],
    },
  },
  {
    name: 'get_selected_element',
    description:
      'Get information about the element the user selected in the browser panel',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'apply_css_change',
    description:
      'Inject a live CSS change into the browser panel for instant preview',
    input_schema: {
      type: 'object',
      properties: {
        selector: {
          type: 'string',
          description: 'CSS selector targeting the element',
        },
        css_properties: {
          type: 'object' as const,
          description: 'Object of CSS property: value pairs',
        },
      },
      required: ['selector', 'css_properties'],
    },
  },
  {
    name: 'open_url',
    description: 'Navigate the browser panel to a URL',
    input_schema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'URL to navigate to' },
      },
      required: ['url'],
    },
  },
  {
    name: 'get_page_content',
    description: "Get the current page's HTML content and visible text",
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'read_terminal_output',
    description: 'Get the last N lines of output from a terminal',
    input_schema: {
      type: 'object',
      properties: {
        terminal_id: { type: 'string', description: 'ID of the terminal' },
        lines: {
          type: 'number',
          description: 'Number of lines to retrieve',
          default: 50,
        },
      },
      required: ['terminal_id'],
    },
  },
  {
    name: 'create_terminal',
    description: 'Spawn a new terminal session',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Name for the new terminal' },
        cwd: { type: 'string', description: 'Working directory' },
      },
    },
  },
  {
    name: 'install_package',
    description: 'Install a package using npm, pip, or cargo',
    input_schema: {
      type: 'object',
      properties: {
        package_name: { type: 'string', description: 'Package to install' },
        manager: {
          type: 'string',
          description: 'Package manager (npm, pip, cargo)',
          default: 'npm',
        },
        terminal_id: { type: 'string', description: 'Terminal to use' },
      },
      required: ['package_name'],
    },
  },
  {
    name: 'get_project_structure',
    description: 'Get an overview of the project file tree',
    input_schema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Root path to scan (defaults to workspace)',
        },
      },
    },
  },
  {
    name: 'take_browser_screenshot',
    description: 'Capture a screenshot of the current browser view',
    input_schema: {
      type: 'object',
      properties: {},
    },
  },
];

/** Convert ToolDefinition to the format expected by OpenAI-compatible APIs */
export function toOpenAITool(tool: ToolDefinition) {
  return {
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.input_schema,
    },
  };
}

/** Convert ToolDefinition to the format expected by Anthropic APIs */
export function toAnthropicTool(tool: ToolDefinition) {
  return {
    name: tool.name,
    description: tool.description,
    input_schema: tool.input_schema,
  };
}
