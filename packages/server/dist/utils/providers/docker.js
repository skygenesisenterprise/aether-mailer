import { safeDockerLoginCommand } from "../../services/registry.js";
import { quote } from "shell-quote";
export const buildRemoteDocker = async (application) => {
    const { registryUrl, dockerImage, username, password } = application;
    try {
        if (!dockerImage) {
            throw new Error("Docker image not found");
        }
        let command = `
echo ${quote([`Pulling ${dockerImage}`])};
		`;
        if (username && password) {
            command += `
if ! ${safeDockerLoginCommand(registryUrl || "", username, password)} 2>&1; then
	echo "❌ Login failed";
	exit 1;
fi
`;
        }
        command += `
docker pull ${quote([dockerImage])} 2>&1 || {
  echo "❌ Pulling image failed";
  exit 1;
}

echo "✅ Pulling image completed.";
`;
        return command;
    }
    catch (error) {
        throw error;
    }
};
